import { Injectable, Logger, type BeforeApplicationShutdown, type OnApplicationBootstrap } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ContactQueue, type QueuedContact } from './contact-queue.js'

const providerTimeout = 90_000
const leaseDuration = 120_000
const pollInterval = 2_000
const firstRetryDelay = 30_000
const maxRetryDelay = 3_600_000

@Injectable()
export class ContactService implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger(ContactService.name)
  private readonly endpoint: string
  private readonly formUrl: URL
  private readonly shutdown = new AbortController()
  private timer?: NodeJS.Timeout
  private activeAttempt?: Promise<void>

  constructor(private readonly queue: ContactQueue, config: ConfigService) {
    this.endpoint = config.get<string>('CONTACT_DELIVERY_URL')?.trim()
      || 'https://formsubmit.co/ajax/madar.software@outlook.com'
    const frontendOrigin = config.get<string>('FRONTEND_ORIGIN')?.split(',')[0]?.trim()
    const formUrl = config.get<string>('CONTACT_FORM_URL')?.trim() || frontendOrigin
    if (!formUrl && (config.get('NODE_ENV') === 'production' || config.get('VERCEL') === '1')) {
      throw new Error('Set CONTACT_FORM_URL to the published form URL')
    }
    this.formUrl = new URL(formUrl || 'http://localhost:5173')
  }

  onApplicationBootstrap() {
    this.timer = setInterval(() => this.poll(), pollInterval)
    this.poll()
  }

  async beforeApplicationShutdown() {
    clearInterval(this.timer)
    this.shutdown.abort()
    await this.activeAttempt
  }

  private poll() {
    if (this.activeAttempt) return
    this.activeAttempt = this.deliverNext()
      .catch(() => this.logger.error('Could not process the contact queue'))
      .finally(() => { this.activeAttempt = undefined })
  }

  private async deliverNext() {
    const now = Date.now()
    const contact = this.queue.claim(now, now + leaseDuration)
    if (!contact) return

    const failure = await this.send(contact)
    if (failure) {
      const delay = Math.min(firstRetryDelay * 2 ** Math.min(contact.attempts - 1, 7), maxRetryDelay)
      this.queue.reschedule(contact, Date.now() + delay, failure)
      this.logger.warn(`Submission ${contact.id} will be retried: ${failure}`)
      return
    }

    this.queue.markAccepted(contact)
  }

  private async send({ id, name, email, message, quote }: QueuedContact): Promise<string | undefined> {
    try {
      const endpoint = new URL(this.endpoint)
      const params = new URLSearchParams({
        name,
        email,
        message,
        reference: id,
        _replyto: email,
        _subject: quote ? 'طلب عرض سعر جديد من موقع مدار البرمجيات' : 'استفسار جديد من موقع مدار البرمجيات',
        _template: 'table',
        _captcha: 'false',
        _url: this.formUrl.href,
      })

      let confirmation: URL | undefined
      let body: URLSearchParams | FormData = params
      if (quote?.attachment) {
        if (endpoint.hostname === 'formsubmit.co' && endpoint.pathname.startsWith('/ajax/')) {
          endpoint.pathname = endpoint.pathname.slice('/ajax'.length)
          confirmation = new URL(this.formUrl)
          confirmation.hash = ''
          confirmation.searchParams.set('submission', id)
          params.set('_next', confirmation.href)
        }

        const { name, type, data } = quote.attachment
        const multipart = new FormData()
        for (const [key, value] of params) multipart.append(key, value)
        multipart.append('attachment', new Blob([new Uint8Array(data)], { type }), name)
        body = multipart
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: confirmation ? 'text/html' : 'application/json',
          Origin: this.formUrl.origin,
          Referer: this.formUrl.origin + '/',
        },
        body,
        redirect: confirmation ? 'manual' : 'follow',
        signal: AbortSignal.any([this.shutdown.signal, AbortSignal.timeout(providerTimeout)]),
      })

      return await this.deliveryFailure(response, endpoint, confirmation)
    } catch {
      return 'Could not confirm submission with FormSubmit'
    }
  }

  private async deliveryFailure(response: Response, endpoint: URL, confirmation?: URL) {
    if (confirmation && (response.status === 302 || response.status === 303)) {
      const location = response.headers.get('location')
      await response.body?.cancel()
      if (location && new URL(location, endpoint).href === confirmation.href) return
      return 'FormSubmit did not confirm submission'
    }

    if (!response.ok) {
      await response.body?.cancel()
      return `FormSubmit returned HTTP ${response.status}`
    }

    const activationRequired = /needs activation|activate (?:your |this |the )?form|activation (?:email|link)/i
    if (confirmation && !response.headers.get('content-type')?.includes('application/json')) {
      const page = await response.text()
      return activationRequired.test(page) ? 'FormSubmit requires activation' : 'FormSubmit did not confirm submission'
    }

    const result = await response.json() as { success?: boolean | string, message?: unknown } | null
    if (typeof result?.message === 'string' && activationRequired.test(result.message)) return 'FormSubmit requires activation'
    if (result?.success !== true && result?.success !== 'true') return 'FormSubmit did not confirm submission'
  }
}
