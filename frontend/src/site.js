import { createContext, useContext } from 'react'

export const paths = {
  home: '',
  about: 'about',
  services: 'services',
  portfolio: 'portfolio',
  contact: 'contact',
  quote: 'request-a-quote',
  faq: 'faq',
  privacy: 'privacy-policy',
  terms: 'terms-and-conditions',
}

export function pageUrl(language, page, suffix = '') {
  const path = paths[page]
  return '/' + language + (path ? '/' + path : '') + suffix
}

export const SiteContext = createContext(null)
export const useSite = () => useContext(SiteContext)
