import { flushSync } from 'react-dom';

export function navigateWithTransition(update: () => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce' || !document.startViewTransition) { update(); return; }
  document.startViewTransition(() => flushSync(update));
}

export function bindPointerLight(root: HTMLElement): () => void {
  const ok = matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    document.documentElement.dataset.motion !== "reduce";
  if (!ok) return () => {};
  let raf = 0;
  const move = (event: PointerEvent) => {
    // Glass cards catch a faint light that follows the pointer.
    const target = (event.target as HTMLElement).closest<HTMLElement>(".lg, .x-glass, .morning-tile, .figure-tile, .calm-panel, .division-panel, .eng-stat");
    if (!target) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--lx", `${event.clientX - rect.left}px`);
      target.style.setProperty("--ly", `${event.clientY - rect.top}px`);
    });
  };
  root.addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    root.removeEventListener("pointermove", move);
  };
}

export function morphFrom(trigger: HTMLElement, panel: HTMLElement): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduce") return;
  const origin = trigger.getBoundingClientRect();
  const target = panel.getBoundingClientRect();
  if (!target.width || !target.height) return;
  const easing = getComputedStyle(document.documentElement).getPropertyValue("--ease-snap").trim() || "ease-out";
  panel.animate(
    [
      {
        transformOrigin: "top left",
        transform: `translate(${origin.left - target.left}px, ${origin.top - target.top}px) scale(${origin.width / target.width}, ${origin.height / target.height})`,
        opacity: 0.35,
      },
      { transformOrigin: "top left", transform: "none", opacity: 1 },
    ],
    { duration: 320, easing, fill: "backwards" },
  );
}
