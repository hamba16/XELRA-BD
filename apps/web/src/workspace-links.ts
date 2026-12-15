export function openWorkspace(path: string) {
 const target = new URL(path, location.origin);
 if (target.origin !== location.origin) return;
 history.pushState({}, '', `${target.pathname}${target.search}${target.hash}`);
 window.dispatchEvent(new PopStateEvent('popstate'));
}
