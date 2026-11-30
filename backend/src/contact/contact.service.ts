import { randomUUID } from 'node:crypto'
import { BadGatewayException, Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { ContactDto } from './contact.dto.js'

const providerTimeout = 15_000
const attachmentTimeout = 90_000
const providerResponseLimit = 16_384

const providerMessages = [
  ['activation_required', /needs activation|not (?:yet )?activated|activate (?:your |this |the )?form|activation (?:email|link)/i],
  ['form_url_required', /\b_url\b|open (?:this|the) page through a web server|referr?er (?:is )?(?:missing|required)/i],
  ['captcha_required', /(?:re)?captcha (?:is )?(?:required|invalid)|(?:complete|solve) (?:the )?(?:re)?captcha|verify (?:that )?you are human/i],
  ['recipient_or_form_invalid', /(?:invalid|unknown) (?:recipient|form)|(?:recipient|form) (?:is )?not found/i],
] as const

const networkCodes = new Set([
  'ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET',
  'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
])

interface MailAttachment {
  name: string
  type: string
  data: Uint8Array
}

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name)
  private readonly endpoint: string
  private readonly formUrl: URL

  constructor(config: ConfigService) {
    this.endpoint = config.get<string>('CONTACT_DELIVERY_URL')?.trim()
      || 'https://formsubmit.co/ajax/madar.software@outlook.com'
    const frontendOrigin = config.get<string>('FRONTEND_ORIGIN')?.split(',')[0]?.trim()
    const formUrl = config.get<string>('CONTACT_FORM_URL')?.trim() || frontendOrigin
    if (!formUrl && (config.get('NODE_ENV') === 'production' || config.get('VERCEL') === '1')) {
      throw new Error('Set CONTACT_FORM_URL to the published form URL')
    }
    this.formUrl = new URL(formUrl || 'http://localhost:5173')
  }

  async deliver(submission: ContactDto, quote?: { attachment?: MailAttachment }) {
    const id = submission.requestId ?? randomUUID()
    const attachment = quote?.attachment
    const timeoutMs = attachment ? attachmentTimeout : providerTimeout
    const context = { form: quote ? 'quote' : 'contact', attachment: Boolean(attachment), timeoutMs }
    const signal = AbortSignal.timeout(timeoutMs)
    const start = performance.now()
    let upstreamStatus: number | undefined
    let cloudflareRay: string | undefined
    let phase = 'configuration'
    let failure
    try {
      const endpoint = new URL(this.endpoint)
      if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('Invalid delivery protocol')
      const isFormSubmit = endpoint.hostname === 'formsubmit.co'
      if (isFormSubmit) {
        const recipient = /^\/(?:ajax\/)?([^/]+)\/?$/.exec(endpoint.pathname)?.[1]
        if (!recipient || recipient === 'ajax' || endpoint.protocol !== 'https:') {
          throw new Error('Invalid FormSubmit endpoint')
        }
        endpoint.pathname = attachment ? `/${recipient}` : `/ajax/${recipient}`
      }

      const fields = {
        name: submission.name,
        email: submission.email,
        message: submission.message,
        reference: id,
        _replyto: submission.email,
        _subject: quote ? 'طلب عرض سعر جديد من موقع مدار البرمجيات' : 'استفسار جديد من موقع مدار البرمجيات',
        _template: 'table',
        _captcha: 'false',
        _url: this.formUrl.href,
      }
      const json = isFormSubmit && !attachment
      const headers: Record<string, string> = {
        Accept: isFormSubmit && attachment ? 'text/html' : 'application/json',
        Origin: this.formUrl.origin,
        Referer: this.formUrl.origin + '/',
      }

      let confirmation: URL | undefined
      let body: URLSearchParams | FormData | string
      if (attachment) {
        const multipart = new FormData()
        for (const [key, value] of Object.entries(fields)) multipart.append(key, value)
        if (isFormSubmit) {
          confirmation = new URL(this.formUrl)
          confirmation.hash = ''
          confirmation.searchParams.set('submission', id)
          multipart.set('_next', confirmation.href)
        }
        const { name, type, data } = attachment
        multipart.append('attachment', new Blob([new Uint8Array(data)], { type }), name)
        body = multipart
      } else if (json) {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(fields)
      } else {
        body = new URLSearchParams(fields)
      }

      phase = 'connection'
      this.logger.log(JSON.stringify({ event: 'formsubmit_request', ...context }))
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body,
        redirect: 'manual',
        signal,
      })
      upstreamStatus = response.status
      const ray = response.headers.get('cf-ray')
      if (isFormSubmit && ray && /^[a-f0-9]{16,32}-[A-Z]{3}$/.test(ray)) cloudflareRay = ray
      phase = 'response'
      failure = await this.deliveryFailure(response, endpoint, confirmation)
    } catch (error) {
      const cause = (error as { cause?: { code?: string } } | null)?.cause?.code
      failure = {
        reason: phase === 'configuration' ? 'invalid_endpoint'
          : signal.aborted ? 'timeout'
            : phase === 'connection' ? 'connection_error' : 'response_read_error',
        networkCode: cause && networkCodes.has(cause) ? cause : undefined,
      }
    }
    const timing = { upstreamStatus: upstreamStatus ?? null, elapsedMs: Math.round(performance.now() - start) }
    if (!failure) {
      this.logger.log(JSON.stringify({ event: 'formsubmit_accepted', ...context, ...timing }))
      return
    }

    // Allowlisted metadata only. Provider bodies and headers can echo submissions or tokens.
    this.logger.warn(JSON.stringify({
      event: 'formsubmit_failure',
      ...context,
      phase,
      ...timing,
      cloudflareRay,
      ...failure,
    }))
    throw new BadGatewayException('Could not confirm submission with FormSubmit')
  }

  private async deliveryFailure(response: Response, endpoint: URL, confirmation?: URL) {
    if (response.headers.get('cf-mitigated') === 'challenge') {
      await response.body?.cancel()
      return { reason: 'cloudflare_challenge' }
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      await response.body?.cancel()
      if (confirmation && (response.status === 302 || response.status === 303)
        && location && URL.parse(location, endpoint)?.href === confirmation.href) return
      return { reason: 'unexpected_redirect' }
    }

    const { text, truncated } = await this.readProviderResponse(response)
    let result: { success?: unknown, message?: unknown } | undefined
    try {
      if (!truncated) result = JSON.parse(text) as typeof result
    } catch {
      // Error pages and proxy responses are not always JSON.
    }
    const format = truncated ? 'truncated' : result !== undefined ? 'json'
      : text.startsWith('<') ? 'html' : text ? 'text' : 'empty'
    const success = result?.success === true || result?.success === 'true'
    const providerSuccess = success ? 'true' : result?.success === false || result?.success === 'false' ? 'false' : 'missing'
    const message = typeof result?.message === 'string' ? result.message : format === 'json' ? '' : text
    const knownReason = providerMessages.find(([, pattern]) => pattern.test(message))?.[0]
    if (response.ok && success && !knownReason) return
    const reason = knownReason ?? (!response.ok ? 'provider_http_error'
      : providerSuccess === 'false' ? 'provider_rejected' : 'unconfirmed_response')
    return { reason, format, providerSuccess }
  }

  private async readProviderResponse(response: Response) {
    const reader = response.body?.getReader()
    if (!reader) return { text: '', truncated: false }
    const decoder = new TextDecoder()
    let text = ''
    let remaining = providerResponseLimit
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) return { text: (text + decoder.decode()).trim(), truncated: false }
        text += decoder.decode(value.subarray(0, remaining), { stream: true })
        remaining -= value.byteLength
        if (remaining >= 0) continue
        await reader.cancel()
        return { text: text.trim(), truncated: true }
      }
    } finally {
      reader.releaseLock()
    }
  }
}
