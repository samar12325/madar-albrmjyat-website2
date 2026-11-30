const recipient = 'madar.software@outlook.com'
const ajaxEndpoint = 'https://formsubmit.co/ajax/' + recipient
const attachmentEndpoint = 'https://formsubmit.co/' + recipient
const confirmationTimeout = 120_000
const slowResponseDelay = 4_000
const recentAttempts = new Map()
const activeForms = new Set()

function canSubmit(kind) {
  const key = 'madar-form-attempts-' + kind
  let attempts = recentAttempts.get(kind) ?? []
  try {
    const stored = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(stored)) attempts = stored
  } catch {
    // Use the in-page limit if browser storage is unavailable.
  }

  const now = Date.now()
  attempts = attempts.filter((time) => Number.isFinite(time) && time > now - 60_000 && time <= now)
  if (attempts.length >= 5) return false
  attempts.push(now)
  recentAttempts.set(kind, attempts)
  try {
    localStorage.setItem(key, JSON.stringify(attempts))
  } catch {
    // The in-page limit still applies.
  }
  return true
}

async function submitText(fields) {
  const response = await fetch(ajaxEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(fields),
    redirect: 'error',
    signal: AbortSignal.timeout(confirmationTimeout),
  })
  if (!response.ok) {
    return { 400: 'invalid', 401: 'receiveFailed', 403: 'receiveFailed', 429: 'rateLimited' }[response.status] ?? 'receiveUnconfirmed'
  }

  const result = await response.json()
  if (/needs activation|not (?:yet )?activated|activate (?:your |this |the )?form|activation (?:email|link)|confirm (?:your |the )?email/i
    .test(typeof result?.message === 'string' ? result.message : '')) return 'receiveUnconfirmed'
  if (result?.success === true || result?.success === 'true') return 'received'
  return result?.success === false || result?.success === 'false' ? 'receiveFailed' : 'receiveUnconfirmed'
}

function submitAttachment(fields, attachment) {
  const token = crypto.randomUUID()
  const confirmation = new URL('formsubmit-confirmation.html', window.location.href)
  confirmation.searchParams.set('submission', token)

  const frame = document.createElement('iframe')
  frame.name = 'formsubmit-' + token
  frame.hidden = true
  frame.title = 'FormSubmit'
  frame.setAttribute('sandbox', 'allow-forms allow-same-origin')

  const form = document.createElement('form')
  form.hidden = true
  form.method = 'post'
  form.action = attachmentEndpoint
  form.enctype = 'multipart/form-data'
  form.target = frame.name

  for (const [name, value] of Object.entries({ ...fields, _next: confirmation.href, _captcha: 'false' })) {
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = name
    input.value = value
    form.append(input)
  }

  const input = document.createElement('input')
  input.type = 'file'
  input.name = 'attachment'
  const transfer = new DataTransfer()
  transfer.items.add(attachment)
  input.files = transfer.files
  form.append(input)

  return new Promise((resolve) => {
    function finish(status) {
      window.clearTimeout(timeout)
      frame.remove()
      form.remove()
      resolve(status)
    }

    const timeout = window.setTimeout(() => finish('receiveUnconfirmed'), confirmationTimeout)
    frame.addEventListener('load', () => {
      try {
        if (frame.contentWindow.location.href === confirmation.href
          && frame.contentDocument.querySelector('meta[name="formsubmit-confirmation"]')) finish('received')
      } catch {
        finish('receiveUnconfirmed')
      }
    })
    try {
      document.body.append(frame, form)
      form.submit()
    } catch {
      finish('receiveUnconfirmed')
    }
  })
}

export async function submitForm(kind, payload, { reference, attachment, onSlow }) {
  if (activeForms.has(kind) || !canSubmit(kind)) return 'rateLimited'
  activeForms.add(kind)

  const fields = {
    ...payload,
    ...(reference ? { reference } : {}),
    _replyto: payload.email,
    _subject: kind === 'quote' ? 'طلب عرض سعر جديد من موقع مدار البرمجيات' : 'استفسار جديد من موقع مدار البرمجيات',
    _template: 'table',
    _url: window.location.href,
    _honey: '',
  }
  const slowResponse = window.setTimeout(onSlow, slowResponseDelay)
  try {
    return await (attachment ? submitAttachment(fields, attachment) : submitText(fields))
  } catch {
    return 'receiveUnconfirmed'
  } finally {
    window.clearTimeout(slowResponse)
    activeForms.delete(kind)
  }
}
