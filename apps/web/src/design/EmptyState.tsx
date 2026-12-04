export function EmptyState({ title, body, action }: { title: string; body: string; action?: { label: string; onClick: () => void } }) {
  return <section className="empty record-empty" role="status">
    <i className="empty-mark" aria-hidden="true" />
    <h3>{title}</h3><p>{body}</p>{action && <button type="button" onClick={action.onClick}>{action.label}</button>}
  </section>;
}
