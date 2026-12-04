import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type Slots = ComponentPropsWithoutRef<'main'> & {
  heading?: ReactNode;
  filters?: ReactNode;
  tabs?: ReactNode;
  drawer?: ReactNode;
};
function Frame({ kind, heading, filters, tabs, drawer, children, className = '', ...props }: Slots & { kind: string }) {
  return <main {...props} className={`archetype archetype-${kind} ${className}`} data-archetype={kind}>
    {heading}{filters && <div className="archetype-filters">{filters}</div>}{tabs}
    {children}{drawer}
  </main>;
}
export function Home(props: Slots) { return <Frame {...props} kind="home" />; }
export function Collection(props: Slots) { return <Frame {...props} kind="collection" />; }
export function Workspace(props: Slots) { return <Frame {...props} kind="workspace" />; }
export function Flow(props: Slots) { return <Frame {...props} kind="flow" />; }
export function Reader({ toolbar, thumbnails, children, detail }: { toolbar: ReactNode; thumbnails?: ReactNode; children: ReactNode; detail?: ReactNode }) {
  return <section className="archetype-reader" data-archetype="reader">{toolbar}<div className="reader-layout">{thumbnails}<div className="reader-table">{children}</div>{detail}</div></section>;
}
