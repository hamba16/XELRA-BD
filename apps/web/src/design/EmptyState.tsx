export interface EmptyStateProps { title: string; body: string; starter?: string; lifecycle?: readonly string[]; action?: { label: string; onClick: () => void } }
export function EmptyState({ title, body, starter, lifecycle, action }: EmptyStateProps) {
  return <section className="empty record-empty" role="status">
    <i className="empty-mark" aria-hidden="true" />
    <h3>{title}</h3><p>{body}</p>{starter && <p><strong>Starting point:</strong> {starter}</p>}{lifecycle && <ol className="reference-lifecycle" aria-label="Suggested workflow">{lifecycle.map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span>{step}</li>)}</ol>}{action && <button type="button" onClick={action.onClick}>{action.label}</button>}
  </section>;
}
