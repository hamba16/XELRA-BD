import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

/* Subtle motion, shared. Everything here stands still for anyone whose device asks for reduced motion. */
export const prefersReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const NUMBER = /-?\d[\d,]*(?:\.\d+)?/;

/** Counts a figure up from zero the first time it appears ("UGX 36.0m", "35%", "14"), keeping its prefix, suffix,
    decimals and thousands separators. Anything that is not a plain number is shown as it is. */
export function CountUp({ value, duration = 700 }: { value: ReactNode; duration?: number }) {
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value : null;
  const match = text ? NUMBER.exec(text) : null;
  const [progress, setProgress] = useState(() => (match && !prefersReducedMotion() ? 0 : 1));
  useEffect(() => {
    if (progress === 1) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!text || !match) return <>{value}</>;
  if (progress >= 1) return <Currency text={text} />;
  const raw = match[0];
  const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
  const target = Number(raw.replaceAll(",", ""));
  const current = target * progress;
  const shown = raw.includes(",")
    ? current.toLocaleString("en-GB", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : current.toFixed(decimals);
  return <Currency text={`${text.slice(0, match.index)}${shown}${text.slice(match.index + raw.length)}`} />;
}

/** Sets the currency code small beside the amount ("UGX 13.18bn"), so large sums stay on one line. */
export function Currency({ text }: { text: string }) {
  const m = /^(UGX)\s+(.*)$/.exec(text);
  if (!m) return <>{text}</>;
  return <><span className="ccy">{m[1]}</span> {m[2]}</>;
}

/** The side menu's highlight: one pill that slides to whichever item is selected. */
export function useRailPill(navRef: RefObject<HTMLElement | null>, deps: unknown[]) {
  const [pill, setPill] = useState<{ top: number; left: number; width: number; height: number; tone: string } | null>(null);
  // The pill is visible only while it travels; at rest the selected item shows its own highlight.
  const [moving, setMoving] = useState(false);
  const last = useRef<{ top: number; left: number } | null>(null);
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setMoving(false), 600);
    return () => clearTimeout(timer);
  }, [moving]);
  useEffect(() => {
    const measure = () => {
      const nav = navRef.current;
      const current = nav?.querySelector<HTMLElement>('button[aria-current="page"]');
      if (!nav || !current) { setPill(null); last.current = null; return; }
      const tone = current.querySelector(".division-mark.is-eng") ? "eng" : current.querySelector(".division-mark.is-amg") ? "amg" : "ink";
      const next = { top: current.offsetTop, left: current.offsetLeft, width: current.offsetWidth, height: current.offsetHeight, tone };
      const moved = last.current && (last.current.top !== next.top || last.current.left !== next.left);
      if (moved && !prefersReducedMotion() && document.documentElement.dataset.motion !== "reduce") setMoving(true);
      last.current = { top: next.top, left: next.left };
      setPill(next);
    };
    measure();
    const nav = navRef.current;
    const observer = typeof ResizeObserver !== "undefined" && nav ? new ResizeObserver(measure) : null;
    if (observer && nav) observer.observe(nav);
    return () => observer?.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return pill ? { ...pill, moving, rest: () => setMoving(false) } : null;
}
