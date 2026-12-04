export function openInbox() {
  history.pushState({}, '', '/inbox');
  dispatchEvent(new PopStateEvent('popstate'));
}
export function EmptyState({ title, body, action = { label: 'Open inbox', onClick: openInbox } }: { title: string; body: string; action?: { label: string; onClick: () => void } }) {
  return <section className="empty record-empty" role="status" style={{ position: 'relative', isolation: 'isolate', overflow: 'hidden' }}>
    <img src="/brand/mark.svg" alt="" aria-hidden="true" style={{ position: 'absolute', right: 24, top: 16, width: 100, height: 86, opacity: .05, zIndex: -1 }} />
    <h3>{title}</h3><p>{body}</p><button type="button" onClick={action.onClick}>{action.label}</button>
  </section>;
}
