import {
  BadgeCheck, ChevronDown, ClipboardList, CodeXml, Database, Globe, Globe2, Headset,
  LayoutDashboard, ListChecks, PanelsTopLeft, ScanSearch, SlidersHorizontal, Smartphone, SquareCode, Workflow,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import laptopImage from '../assets/madar-laptop.webp'
import { homeServiceKeys, serviceKeys } from './content'
import { CallToAction, PageIntro, SectionHeading } from './PageParts'
import { ProjectCards } from './Projects'
import { useSite } from './site'

const serviceIcons = {
  web: Globe2, management: Workflow, design: PanelsTopLeft, dashboard: LayoutDashboard,
  database: Database, enhancement: CodeXml, support: Headset,
}
const valueIcons = [SlidersHorizontal, BadgeCheck, ListChecks, ScanSearch]
const purposeIcons = [ScanSearch, ClipboardList]
const heroServices = [
  ['web', Globe], ['management', SquareCode], ['design', Smartphone], ['support', Headset],
]

function Hero() {
  const { t, url } = useSite()

  return (
    <section className="hero">
      <div className="container hero-layout">
        <div className="hero-copy">
          <h1><span>{t.hero.title[0]}</span>{' '}<span>{t.hero.title[1]}</span>{' '}<em>{t.hero.title[2]}</em></h1>
          <p className="hero-description">{t.hero.description}</p>
          <Link className="button button-primary hero-action" to={url('quote')}>{t.hero.primary}</Link>
        </div>
        <img className="hero-art" src={laptopImage} width="1240" height="930" fetchPriority="high" alt="" />
      </div>
      <nav className="hero-services" aria-label={t.pages.services}>
        <ul className="container hero-service-list" role="list">
          {heroServices.map(([id, Icon]) => {
            const [first, second] = t.hero.highlights[id]
            return (
              <li key={id}>
                <Link to={url('services', '#' + id)}>
                  <Icon size={36} strokeWidth={1.6} aria-hidden="true" />
                  <span>{first}{' '}<span>{second}</span></span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </section>
  )
}

function HomeAbout() {
  const { t, url } = useSite()

  return (
    <section className="section home-about">
      <div className="container">
        <div className="home-about-panel">
          <h2>{t.pages.about}</h2>
          <div>
            <p>{t.about.introduction}</p>
            <Link className="text-link" to={url('about')}>{t.about.link}</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function ServiceCards({ featured = false }) {
  const { t, url } = useSite()

  return (
    <div className="service-grid">
      {(featured ? homeServiceKeys : serviceKeys).map((id) => {
        const [name, description, shortName] = t.services.items[id]
        const Icon = serviceIcons[id]
        return (
          <article key={id} id={featured ? undefined : id} tabIndex={featured ? undefined : -1} className="service-card">
            <span className="service-icon" aria-hidden="true"><Icon size={25} strokeWidth={1.7} /></span>
            <h3>{featured ? shortName : name}</h3>
            <p>{featured && id === 'enhancement' ? t.services.systemDescription : description}</p>
            {!featured && <Link className="text-link" to={url('quote', '?service=' + id)} aria-label={t.services.request + ' — ' + name}>{t.services.request}</Link>}
          </article>
        )
      })}
    </div>
  )
}

function HomeServices() {
  const { t, url } = useSite()

  return (
    <section className="section services">
      <div className="container">
        <SectionHeading title={t.services.title} description={t.services.description} action={t.services.link} to={url('services')} />
        <ServiceCards featured />
      </div>
    </section>
  )
}

function HomePortfolio() {
  const { t, url } = useSite()

  return (
    <section className="section work">
      <div className="container">
        <SectionHeading title={t.pages.portfolio} action={t.portfolio.link} to={url('portfolio')} />
        <ProjectCards />
      </div>
    </section>
  )
}

function WhyMadar() {
  const { t } = useSite()

  return (
    <section className="section values">
      <div className="container">
        <SectionHeading title={t.why.title} />
        <div className="value-grid">
          {t.why.items.map(([title, description], index) => {
            const Icon = valueIcons[index]
            return (
              <article key={title} className="value-card">
                <span className="service-icon" aria-hidden="true"><Icon size={23} strokeWidth={1.7} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Process() {
  const { t, language } = useSite()
  const formatNumber = new Intl.NumberFormat(language === 'ar' ? 'ar-SA-u-nu-arab' : 'en')

  return (
    <section className="section process">
      <div className="container">
        <SectionHeading title={t.process.title} />
        <ol className="process-list" role="list">
          {t.process.items.map(([title, description], index) => (
            <li key={title}>
              <span className="step-number" aria-hidden="true">{formatNumber.format(index + 1)}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function FaqItems({ featured = false }) {
  const { t } = useSite()
  const items = featured ? t.faq.items.slice(0, 3) : t.faq.items

  return (
    <div className="faq-list">
      {items.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}<ChevronDown size={22} aria-hidden="true" /></summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  )
}

function HomeFaq() {
  const { t, url } = useSite()

  return (
    <section className="section home-faq">
      <div className="container faq-layout">
        <div>
          <h2>{t.pages.faq}</h2>
          <p>{t.faq.description}</p>
          <Link className="text-link" to={url('faq')}>{t.faq.link}</Link>
        </div>
        <FaqItems featured />
      </div>
    </section>
  )
}

export function HomePage() {
  return (
    <>
      <Hero />
      <HomeAbout />
      <HomeServices />
      <HomePortfolio />
      <WhyMadar />
      <Process />
      <HomeFaq />
      <CallToAction />
    </>
  )
}

export function AboutPage() {
  const { t } = useSite()

  return (
    <>
      <PageIntro title={t.pages.about} description={t.about.introduction} />
      <section className="section">
        <div className="container purpose-grid">
          {t.about.purpose.map(([title, description], index) => {
            const Icon = purposeIcons[index]
            return (
              <article key={title} className="purpose-card">
                <span className="service-icon" aria-hidden="true"><Icon size={24} strokeWidth={1.7} /></span>
                <h2>{title}</h2>
                <p>{description}</p>
              </article>
            )
          })}
        </div>
      </section>
      <Process />
      <CallToAction />
    </>
  )
}

export function ServicesPage() {
  const { t } = useSite()

  return (
    <>
      <PageIntro title={t.services.title} description={t.services.description} />
      <section className="section page-services" aria-label={t.pages.services}>
        <div className="container"><ServiceCards /></div>
      </section>
      <CallToAction />
    </>
  )
}

export function PortfolioPage() {
  const { t } = useSite()

  return (
    <>
      <PageIntro title={t.pages.portfolio} description={t.portfolio.description} />
      <section className="section work" aria-label={t.pages.portfolio}>
        <div className="container"><ProjectCards standalone /></div>
      </section>
      <CallToAction />
    </>
  )
}

export function FaqPage() {
  const { t } = useSite()

  return (
    <>
      <PageIntro title={t.pages.faq} description={t.faq.description} />
      <section className="section" aria-label={t.pages.faq}>
        <div className="container reading-width"><FaqItems /></div>
      </section>
      <CallToAction />
    </>
  )
}

export function PolicyPage({ page }) {
  const { t } = useSite()
  const policy = t[page]

  return (
    <>
      <PageIntro title={t.pages[page]} label={policy.draft} />
      <div className="container section reading-width policy-content">
        {policy.sections.map(([title, description]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
          </section>
        ))}
      </div>
    </>
  )
}
