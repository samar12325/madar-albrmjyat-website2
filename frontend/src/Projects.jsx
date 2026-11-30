import { Check } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import rahhalPreview from '../assets/rahhal-home.webp'
import { MissingPage, PageIntro } from './PageParts'
import { useSite } from './site'

const projects = [
  {
    id: 'rahhal',
    website: 'https://www.rahhal.it.com/home',
    service: 'web',
    preview: { src: rahhalPreview, width: 1440, height: 840 },
  },
]

function ProjectPreview({ preview, alt }) {
  return (
    <div className="project-visual">
      <img {...preview} alt={alt} loading="lazy" decoding="async" />
    </div>
  )
}

function LiveProjectLink({ website, className }) {
  const { t } = useSite()

  return <a className={className} href={website} target="_blank" rel="noopener">{t.portfolio.visit}</a>
}

export function ProjectCards({ standalone = false }) {
  const { t, url } = useSite()
  const Heading = standalone ? 'h2' : 'h3'

  return (
    <div className="work-grid">
      {projects.map(({ id, preview, website }) => {
        const project = t.portfolio.items[id]
        return (
          <article className="project-card" key={id}>
            <ProjectPreview preview={preview} alt={project.previewAlt} />
            <div className="project-info">
              <p className="project-category">{project.type}</p>
              <Heading>{project.title}</Heading>
              <p>{project.summary}</p>
              <div className="project-actions">
                <Link className="button button-secondary" to={url('portfolio', '/' + id)} aria-label={t.portfolio.details + ' — ' + project.title}>
                  {t.portfolio.details}
                </Link>
                <LiveProjectLink className="project-button" website={website} />
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default function ProjectDetails() {
  const { projectId } = useParams()
  const { t, url } = useSite()
  const entry = projects.find(({ id }) => id === projectId)

  if (!entry) return <MissingPage />

  const project = t.portfolio.items[entry.id]

  return (
    <>
      <PageIntro title={project.title} description={project.summary} label={project.type}>
        <Link className="text-link breadcrumb" to={url('portfolio')}>{t.portfolio.back}</Link>
      </PageIntro>
      <section className="section project-detail">
        <div className="container">
          <div className="detail-preview"><ProjectPreview preview={entry.preview} alt={project.previewAlt} /></div>
          <div className="detail-layout">
            <div>
              <h2>{t.portfolio.overview}</h2>
              <p>{project.overview}</p>
              <div className="project-actions">
                <LiveProjectLink className="button button-primary" website={entry.website} />
                <Link className="button button-secondary" to={url('quote', '?service=' + entry.service)}>{t.portfolio.request}</Link>
              </div>
            </div>
            <div className="feature-card">
              <h2>{t.portfolio.features}</h2>
              <ul>
                {project.features.map((feature) => (
                  <li key={feature}><Check size={19} aria-hidden="true" /> {feature}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
