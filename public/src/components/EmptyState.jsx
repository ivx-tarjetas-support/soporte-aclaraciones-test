export default function EmptyState({ icon: Icon, title, description }) {
  return (
    <div
      role="status"
      className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-saas-border px-4 py-12 text-center"
    >
      {Icon ? <Icon className="mb-3 h-8 w-8 text-saas-muted" aria-hidden="true" /> : null}
      <p className="text-sm font-medium text-saas-text">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-sm text-saas-muted">{description}</p> : null}
    </div>
  )
}
