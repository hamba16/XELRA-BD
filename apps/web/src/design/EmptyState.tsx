export function openInbox() {
  history.pushState({}, '', '/inbox');
  dispatchEvent(new PopStateEvent('popstate'));
}
export function EmptyState({ title, body, action = { label: 'Open inbox', onClick: openInbox } }: { title: string; body: string; action?: { label: string; onClick: () => void } }) {
  return <section className="empty record-empty" role="status">
    <i className="empty-mark" aria-hidden="true" />
    <h3>{title}</h3><p>{body}</p><button type="button" onClick={action.onClick}>{action.label}</button>
  </section>;
}
