import { Search } from 'lucide-react'

export function Metric({ icon: Icon, label, value, detail, tone = 'navy' }) {
  return (
    <article className={`main-metric ${tone}`}>
      <div className="main-metric-heading">
        <span>{label}</span>
        <Icon size={17} aria-hidden="true" />
      </div>
      <strong>{value}</strong>
      <span className="main-metric-detail">{detail}</span>
    </article>
  )
}

export function PageIntro({ eyebrow, title, description, actions }) {
  return (
    <header className="main-page-intro">
      <div>
        {eyebrow && <span className="main-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="main-intro-actions">{actions}</div>}
    </header>
  )
}

export function SearchField({ placeholder }) {
  return (
    <label className="main-search">
      <Search size={16} aria-hidden="true" />
      <span className="sr-only">Buscar</span>
      <input type="search" placeholder={placeholder} />
      <kbd>⌘ K</kbd>
    </label>
  )
}

export function SectionTitle({ title, detail, action }) {
  return (
    <div className="main-section-title">
      <div>
        <h2>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      {action}
    </div>
  )
}
