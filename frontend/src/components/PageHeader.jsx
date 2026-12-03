export default function PageHeader({ title, description, action }) {
  return (
    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-4">
      <div>
        <h1 className="h2 fw-bold mb-1">{title}</h1>
        <p className="text-secondary mb-0">{description}</p>
      </div>
      {action}
    </div>
  )
}
