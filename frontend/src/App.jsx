import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import SiteLayout from './SiteLayout'
import { MissingPage } from './PageParts'
import { paths } from './site'
import {
  AboutPage, FaqPage, HomePage, PolicyPage, PortfolioPage, ServicesPage,
} from './SitePages'
import ProjectDetails from './Projects'
import { ContactPage, QuotePage } from './SiteForms'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/ar" replace />} />
        <Route path=":language" element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path={paths.about} element={<AboutPage />} />
          <Route path={paths.services} element={<ServicesPage />} />
          <Route path={paths.portfolio} element={<PortfolioPage />} />
          <Route path={paths.portfolio + '/:projectId'} element={<ProjectDetails />} />
          <Route path={paths.contact} element={<ContactPage />} />
          <Route path={paths.quote} element={<QuotePage />} />
          <Route path={paths.faq} element={<FaqPage />} />
          <Route path={paths.privacy} element={<PolicyPage page="privacy" />} />
          <Route path={paths.terms} element={<PolicyPage page="terms" />} />
          <Route path="*" element={<MissingPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
