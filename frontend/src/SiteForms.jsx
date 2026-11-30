import { useRef, useState } from 'react'
import { ChevronDown, CircleCheck, Mail, Paperclip } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { serviceKeys } from './content'
import { PageIntro } from './PageParts'
import { useSite } from './site'

const budgetKeys = ['under-5000', '5000-15000', 'over-15000', 'undecided']
const timelineKeys = ['under-one-month', 'one-to-three-months', 'over-three-months', 'flexible']
const apiOrigin = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')
  .replace(/^(https?:\/\/[^/]+)?\/api$/i, '$1')

async function receiveSubmission(path, payload, timeout = 25_000) {
  const multipart = payload instanceof FormData

  try {
    const response = await fetch(apiOrigin + path, {
      method: 'POST',
      headers: multipart ? undefined : { 'Content-Type': 'application/json' },
      body: multipart ? payload : JSON.stringify(payload),
      signal: AbortSignal.timeout(timeout),
    })

    if (!response.ok) {
      if (response.status === 413 && multipart) return 'fileTooLarge'
      const status = { 400: 'invalid', 429: 'rateLimited', 503: 'receiveFailed' }[response.status]
      return status ?? 'receiveUnconfirmed'
    }

    const result = await response.json()
    return response.status === 202 && result?.received === true ? 'received' : 'receiveUnconfirmed'
  } catch {
    return 'receiveUnconfirmed'
  }
}

function Field({ label, optional, children, wide }) {
  return (
    <label className={wide ? 'form-field form-wide' : 'form-field'}>
      <span>{label}{optional && <small> ({optional})</small>}</span>
      {children}
    </label>
  )
}

function Choice({ name, placeholder, options, defaultValue = '' }) {
  return (
    <span className="select-wrap">
      <select name={name} defaultValue={defaultValue} required>
        <option value="" disabled>{placeholder}</option>
        {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <ChevronDown size={17} aria-hidden="true" />
    </span>
  )
}

function describeQuote(fields, t) {
  const q = t.quote
  const service = fields.get('service')
  const attachment = fields.get('attachment')
  const rows = [
    [q.name, fields.get('name')],
    [q.company, fields.get('company')],
    [q.email, fields.get('email')],
    [q.phone, fields.get('phone')],
    [q.service, service === 'other' ? q.other : t.services.items[service][0]],
    [q.budget, q.budgets[budgetKeys.indexOf(fields.get('budget'))]],
    [q.timeline, q.timelines[timelineKeys.indexOf(fields.get('timeline'))]],
    [q.consentLabel, q.agreed],
    [q.file, attachment.name],
    [q.details, fields.get('details')],
  ]

  return [
    t.pages.quote,
    t.brand,
    '',
    ...rows.filter(([, value]) => value).map(([label, value]) => label + ': ' + value),
  ].join('\n')
}

function QuoteForm({ requestedService }) {
  const { t, url } = useSite()
  const q = t.quote
  const [fileName, setFileName] = useState('')
  const [notice, setNotice] = useState('')
  const submissionPending = useRef(false)
  const submission = useRef(null)
  const services = serviceKeys.map((id) => [id, t.services.items[id][0]]).concat([['other', q.other]])
  const receiving = notice === 'receiving'

  async function submitQuote(event) {
    event.preventDefault()
    if (submissionPending.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    if (fields.get('_honey')) return

    const name = fields.get('name').trim()
    const email = fields.get('email').trim()
    if (!name || !fields.get('phone').trim() || !fields.get('details').trim() || !form.checkValidity()) {
      setNotice('invalid')
      return
    }

    const attachment = fields.get('attachment')
    if (attachment.size > 10_000_000) {
      setNotice('fileTooLarge')
      return
    }

    submission.current ??= {
      id: globalThis.crypto?.randomUUID?.(),
      message: describeQuote(fields, t),
    }
    const payload = new FormData()
    payload.set('name', name)
    payload.set('email', email)
    payload.set('message', submission.current.message)
    payload.set('privacy', fields.get('privacy'))
    if (submission.current.id) payload.set('requestId', submission.current.id)
    if (attachment.name) {
      payload.set('attachmentName', attachment.name)
      payload.set('attachment', attachment)
    }

    submissionPending.current = true
    setNotice('receiving')
    try {
      const status = await receiveSubmission('/api/quotes', payload, attachment.name ? 120_000 : undefined)
      if (status === 'received') {
        form.reset()
        setFileName('')
        submission.current = null
      }
      setNotice(status)
    } finally {
      submissionPending.current = false
    }
  }

  return (
    <form
      className="request-form"
      onSubmit={submitQuote}
      onChange={() => {
        submission.current = null
        setNotice('')
      }}
    >
      <div hidden><input name="_honey" type="text" autoComplete="off" tabIndex={-1} /></div>
      <fieldset disabled={receiving} className="request-fields">
        <Field label={q.name}><input name="name" autoComplete="name" maxLength={120} required /></Field>
        <Field label={q.company} optional={q.optional}><input name="company" autoComplete="organization" maxLength={120} /></Field>
        <Field label={q.email}><input name="email" type="email" autoComplete="email" dir="ltr" maxLength={254} required /></Field>
        <Field label={q.phone}><input name="phone" type="tel" autoComplete="tel" dir="ltr" maxLength={70} required /></Field>
        <Field label={q.service}>
          <Choice name="service" placeholder={q.selectService} options={services} defaultValue={requestedService} />
        </Field>
        <Field label={q.budget}>
          <Choice name="budget" placeholder={q.selectBudget} options={budgetKeys.map((value, index) => [value, q.budgets[index]])} />
        </Field>
        <Field label={q.timeline} wide>
          <Choice name="timeline" placeholder={q.selectTimeline} options={timelineKeys.map((value, index) => [value, q.timelines[index]])} />
        </Field>
        <Field label={q.details} wide><textarea name="details" rows={5} maxLength={30_000} required /></Field>
        <Field label={q.file} optional={q.optional} wide>
          <span className="file-upload">
            <input
              name="attachment"
              type="file"
              aria-describedby="quote-file-name"
              onChange={(event) => setFileName(event.currentTarget.files[0]?.name ?? '')}
            />
            <span className="file-upload-button" aria-hidden="true"><Paperclip size={17} /> {q.fileAction}</span>
            <span className="file-name" id="quote-file-name" dir="auto">{fileName || q.noFile}</span>
          </span>
        </Field>
        <div className="form-wide consent">
          <label>
            <input name="privacy" type="checkbox" required aria-label={q.consentLabel} />
            <span>{q.consent[0]}</span>
          </label>
          <Link className="text-link" to={url('privacy')} target="_blank" rel="noopener">{q.consent[1]}</Link>
        </div>
        <p className="form-wide form-status quote-status" role="status" data-state={notice}>
          {notice === 'received' && <CircleCheck size={18} aria-hidden="true" />}
          {notice && !receiving && (q[notice] ?? t.contact[notice])}
        </p>
        <div className="form-wide form-actions">
          <button className="button button-primary" type="submit">{receiving ? (fileName ? q.uploading : q.receiving) : q.submit}</button>
          <p>{q.reviewNote}</p>
        </div>
      </fieldset>
    </form>
  )
}

export function QuotePage() {
  const { t } = useSite()
  const [params] = useSearchParams()
  const service = params.get('service')
  const requestedService = serviceKeys.includes(service) ? service : ''

  return (
    <>
      <PageIntro title={t.quote.title} description={t.quote.description} label={t.pages.quote} />
      <section className="section form-section" aria-label={t.pages.quote}>
        <div className="container form-shell"><QuoteForm key={requestedService} requestedService={requestedService} /></div>
      </section>
    </>
  )
}

export function ContactPage() {
  const { t, url } = useSite()
  const [notice, setNotice] = useState('')
  const submissionPending = useRef(false)
  const submission = useRef(null)
  const receiving = notice === 'receiving'

  async function sendMessage(event) {
    event.preventDefault()
    if (submissionPending.current) return

    const form = event.currentTarget
    const fields = new FormData(form)
    if (fields.get('_honey')) return

    const contact = {
      name: fields.get('name').trim(),
      email: fields.get('email').trim(),
      message: fields.get('message').trim(),
    }
    if (!form.checkValidity() || !contact.name || !contact.message) {
      setNotice('invalid')
      return
    }

    const content = JSON.stringify(contact)
    if (submission.current?.content !== content) {
      submission.current = { content, id: globalThis.crypto?.randomUUID?.() }
    }

    submissionPending.current = true
    setNotice('receiving')
    try {
      const status = await receiveSubmission('/api/contact', { ...contact, requestId: submission.current.id })
      if (status === 'received') {
        form.reset()
        submission.current = null
      }
      setNotice(status)
    } finally {
      submissionPending.current = false
    }
  }

  return (
    <>
      <PageIntro title={t.contact.title} description={t.contact.description} />
      <section className="section form-section">
        <div className="container contact-layout">
          <form className="request-form contact-form" onSubmit={sendMessage} onChange={() => setNotice('')}>
            <h2>{t.contact.formTitle}</h2>
            <div hidden><input name="_honey" type="text" autoComplete="off" tabIndex={-1} /></div>
            <fieldset className="request-fields" disabled={receiving}>
              <Field label={t.quote.name}><input name="name" autoComplete="name" maxLength={120} required /></Field>
              <Field label={t.quote.email}><input name="email" type="email" autoComplete="email" dir="ltr" maxLength={254} required /></Field>
              <Field label={t.contact.message} wide><textarea name="message" rows={5} maxLength={5000} required /></Field>
            </fieldset>
            <p className="form-status" role="status" data-state={notice}>
              {notice === 'received' && <CircleCheck size={18} aria-hidden="true" />}
              {notice && !receiving && t.contact[notice]}
            </p>
            <button type="submit" className="button button-primary" disabled={receiving}>
              <Mail size={17} aria-hidden="true" /> {receiving ? t.contact.receiving : t.contact.action}
            </button>
          </form>
          <aside className="contact-aside">
            <h2>{t.contact.quoteTitle}</h2>
            <p>{t.contact.quoteDescription}</p>
            <Link className="button button-primary" to={url('quote')}>{t.pages.quote}</Link>
          </aside>
        </div>
      </section>
    </>
  )
}
