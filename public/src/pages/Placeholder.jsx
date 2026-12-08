export default function Placeholder({ title, description }) {
  return (
    <section>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-saas-muted">{description}</p>
      <div className="mt-6 rounded-lg border border-saas-border bg-saas-card p-6 text-sm text-saas-muted">
        Esta sección está lista para conectar datos. Por ahora no hay registros.
      </div>
    </section>
  )
}
