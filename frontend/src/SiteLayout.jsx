import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Languages, Menu, X } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { copy } from './content'
import { pageUrl, paths, SiteContext, useSite } from './site'

const logoUrl = import.meta.env.BASE_URL + 'madar-mark.svg'
const navigation = ['home', 'about', 'services', 'portfolio', 'contact']
const legacyRoutes = { home: 'home', about: 'about', services: 'services', work: 'portfolio', contact: 'contact' }

function Brand() {
  const { language, t, url } = useSite()

  return (
    <Link className="brand" to={url('home')} aria-label={t.brand + ' — ' + t.pages.home}>
      <img src={logoUrl} width="48" height="38" alt="" />
      <span className="brand-name">
        <strong>{t.brand}</strong>
        {language === 'ar' && <span dir="ltr" lang="en">MADAR SOFTWARE</span>}
      </span>
    </Link>
  )
}

function Header({ currentPage }) {
  const { language, t, url } = useSite()
  const { pathname, search, hash, key } = useLocation()
  const [menuLocation, setMenuLocation] = useState(null)
  const open = menuLocation === key
  const menuButton = useRef(null)
  const nav = useRef(null)
  const otherLanguage = language === 'ar' ? 'en' : 'ar'
  const otherPath = '/' + otherLanguage + pathname.slice(language.length + 1) + search + hash

  useEffect(() => {
    if (!open) return
    nav.current?.querySelector('a')?.focus()

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setMenuLocation(null)
        menuButton.current?.focus()
      }
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <header className={currentPage === 'home' ? 'site-header site-header--home' : 'site-header'}>
      <div className="container header-inner">
        <Brand />
        <nav ref={nav} id="site-navigation" className={open ? 'site-nav is-open' : 'site-nav'} aria-label={t.nav}>
          {navigation.map((page) => (
            <Link
              key={page}
              to={url(page)}
              aria-current={currentPage === page ? 'page' : undefined}
              onClick={() => setMenuLocation(null)}
            >
              {t.pages[page]}
            </Link>
          ))}
          <Link className="mobile-contact" to={url('quote')} onClick={() => setMenuLocation(null)}>{t.pages.quote}</Link>
        </nav>
        <div className="header-actions">
          <Link className="language-switch" to={otherPath} lang={otherLanguage} hrefLang={otherLanguage} aria-label={t.switchLanguage}>
            <Languages size={19} aria-hidden="true" />
            <span>{copy[otherLanguage].localeName}</span>
          </Link>
          <Link className="button header-contact" to={url('quote')}>{t.pages.quote}</Link>
          <button
            className="menu-toggle"
            type="button"
            ref={menuButton}
            aria-controls="site-navigation"
            aria-expanded={open}
            aria-label={open ? t.closeMenu : t.openMenu}
            onClick={() => setMenuLocation(open ? null : key)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const { t, url } = useSite()
  const items = [
    [t.footer.quick, ['home', 'about', 'portfolio', 'faq'].map((page) => [t.pages[page], url(page)])],
    [t.footer.services, ['web', 'management', 'design', 'support'].map((id) => [t.services.items[id][2], url('services', '#' + id)])],
    [t.footer.contact, ['contact', 'quote'].map((page) => [t.pages[page], url(page)])],
    [t.footer.policies, ['privacy', 'terms'].map((page) => [t.pages[page], url(page)])],
  ]

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-inner">
          <Brand />
          {items.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              {links.map(([label, to]) => <Link key={to} to={to}>{label}</Link>)}
            </nav>
          ))}
        </div>
        <p className="footer-copyright">{t.footer.copyright}</p>
      </div>
    </footer>
  )
}

export default function SiteLayout() {
  const { language } = useParams()
  const { pathname, hash } = useLocation()
  const previousPage = useRef(null)
  const main = useRef(null)
  const t = Object.hasOwn(copy, language) ? copy[language] : undefined
  const segments = pathname.split('/').filter(Boolean).slice(1)
  const pagePath = segments.join('/')
  const projectId = segments.length === 2 && segments[0] === paths.portfolio ? segments[1] : undefined
  const currentPage = projectId ? 'portfolio' : Object.keys(paths).find((page) => paths[page] === pagePath) ?? 'missing'
  const title = projectId ? t?.portfolio.items[projectId]?.title ?? t?.pages.missing : t?.pages[currentPage]
  const description = t?.[currentPage]?.description ?? t?.hero.description

  useLayoutEffect(() => {
    if (!t) return
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    document.title = title + ' | ' + t.brand
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', currentPage === 'home' ? '#091427' : '#f8faff')
  }, [language, t, title, description, currentPage])

  useEffect(() => {
    if (!t) return
    const previous = previousPage.current
    previousPage.current = pagePath
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      target?.scrollIntoView({ behavior: 'instant' })
      target?.focus({ preventScroll: true })
    } else if (previous !== pagePath) {
      if (previous !== null) main.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [t, hash, pagePath])

  if (!t) {
    const legacy = Object.hasOwn(legacyRoutes, language) ? legacyRoutes[language] : undefined
    return <Navigate to={legacy && !pagePath ? pageUrl('ar', legacy) : '/ar/404'} replace />
  }

  return (
    <SiteContext value={{ language, t, url: (page, suffix) => pageUrl(language, page, suffix) }}>
      <a className="skip-link" href="#main" onClick={(event) => {
        event.preventDefault()
        main.current.focus({ preventScroll: true })
        main.current.scrollIntoView()
      }}>{t.skip}</a>
      <Header currentPage={currentPage} />
      <main id="main" tabIndex={-1} ref={main}>
        <Outlet />
      </main>
      <Footer />
    </SiteContext>
  )
}
