/** XELRA navigation: bespoke pictograms with the division's drafting signature. */
export type NavigationIdentity = 'engineering' | 'asset' | 'combined';

const glyphs: Record<string, string> = {
  inbox: 'M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10',
  requests: 'M6 4h12v16H6zM9 3h6v3H9zM9 10h3m-3 4h3m2 1 2 2 4-5',
  projects: 'M3 19h18M5 19V8l7-4 7 4v11M9 19v-7h6v7M12 4v4',
  documents: 'M6 3h9l4 4v14H6zM15 3v5h4M9 12h7m-7 4h5M3 7v14',
  capture: 'M3 8h5l2-3h4l2 3h5v12H3zM15 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0M18 11h1',
  engineering: 'M3 20h18M5 20 11 4h2l6 16M8 13h8M6 18l6-5 6 5M10 7h4',
  assets: 'M12 3 21 8v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9M7 6l10 5',
  people: 'M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0M2 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 5 5v1',
  finance: 'M3 20h18M5 17v-5h3v5m3 0V8h3v9m3 0V4h3v13M4 8l6-5',
  'work-orders': 'M4 5h12v15H4zM7 9h5m-5 4h3m-3 3h3M16 8l4 3-5 7-3 1 1-3z',
  maintenance: 'M14 4a5 5 0 0 0-5 7L3 17l4 4 6-6a5 5 0 0 0 7-6l-4 3-4-4z',
  procurement: 'M3 8l9-5 9 5-9 5zM3 8v10l9 4 9-4V8M12 13v9M8 6l9 5M16 16l2-1',
  inventory: 'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v7H3zM14 15h7v7h-7zM5 7h3m8 0h3m-14 11h3m8 0h3',
  'real-estate': 'M3 21h18M5 21V5l9-2v18M14 10h5v11M8 8h3m-3 4h3m-3 4h3m6-2h1m-1 4h1',
  help: 'M3 5h18v12h-7l-5 4v-4H3zM9 9a3 3 0 0 1 6 0c0 2-3 2-3 4M12 15h.01',
  admin: 'M12 3 21 7v5c0 5-5 8-9 10-4-2-9-5-9-10V7zM8 12l3 3 5-6',
  settings: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6M10 15v6',
  profiles: 'M3 4h14v4M3 4v14h4M7 8h14v14H7zM16 13a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 20v-1a4 4 0 0 1 8 0v1',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6M7 7h4',
  'view-as': 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  'sign-out': 'M10 4H4v16h6M8 12h13m-5-5 5 5-5 5',
};

export function NavigationIcon({ name, identity }: { name: string; identity: NavigationIdentity }) {
  return <svg className="navigation-icon" data-identity={identity} data-symbol={name} viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path className="navigation-glyph" transform="translate(5 5) scale(.9)" d={glyphs[name] || glyphs.projects} />
    {identity === 'engineering' ? <path className="navigation-accent-eng" d="M2 10V3h7M23 29h6v-6M25 4l3 3" />
      : identity === 'asset' ? <path className="navigation-accent-amg" d="M2 10V7a5 5 0 0 1 5-5h3M22 30h3a5 5 0 0 0 5-5v-3M25 3l4 4-4 4" />
      : <><path className="navigation-accent-eng" d="M2 10V3h7M24 28l4-4" /><path className="navigation-accent-amg" d="M22 30h3a5 5 0 0 0 5-5v-3M24 24l4 4" /></>}
  </svg>;
}
