import { Link } from 'react-router-dom'
import { useSite } from './site'

export function SectionHeading({ title, description, action, to }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <Link to={to} className="button button-secondary">{action}</Link>}
    </div>
  )
}

export function PageIntro({ title, description, label, children }) {
  return (
    <section className="page-intro">
      <div className="container">
        {children}
        {label && <p className="eyebrow"><span aria-hidden="true" /> {label}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
    </section>
  )
}

export function CallToAction() {
  const { t, url } = useSite()

  return (
    <section className="section cta-section">
      <div className="container">
        <div className="cta-panel">
          <h2>{t.cta.title}</h2>
          <Link className="button button-primary" to={url('quote')}>{t.cta.action}</Link>
        </div>
      </div>
    </section>
  )
}

export function MissingPage() {
  const { t, url } = useSite()

  return (
    <>
      <PageIntro title={t.pages.missing} description={t.missing.description} />
      <div className="container section">
        <Link className="button button-primary" to={url('home')}>{t.missing.action}</Link>
      </div>
    </>
  )
}
