import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { bindPointerLight } from "./motion";

export type GlassPref = "auto" | "frosted" | "solid";
export type GlassTier = "solid" | "frosted" | "refract";
export type MotionPref = "system" | "reduce";
export type DensityPref = "comfortable" | "compact";

const GLASS_KEY = "xelra.ui.glass";
const MOTION_KEY = "xelra.ui.motion";
const DENSITY_KEY = "xelra.ui.density";
const QUERIES = ["(prefers-reduced-transparency: reduce)", "(prefers-contrast: more)", "(forced-colors: active)", "(prefers-reduced-motion: reduce)"];
const media = (query: string) => typeof matchMedia === "function" && matchMedia(query).matches;

function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    if (value && allowed.includes(value as T)) return value as T;
  } catch {}
  return fallback;
}

export function resolveTier(pref: GlassPref): GlassTier {
  if (pref === "solid") return "solid";
  const canBlur = typeof CSS !== "undefined" &&
    (CSS.supports("backdrop-filter", "blur(1px)") || CSS.supports("-webkit-backdrop-filter", "blur(1px)"));
  if (!canBlur) return "solid";
  if (media("(prefers-reduced-transparency: reduce)") || media("(prefers-contrast: more)") || media("(forced-colors: active)")) return "solid";
  if (pref === "frosted") return "frosted";
  const uad = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[]; mobile?: boolean } }).userAgentData;
  const chromium = Boolean(uad?.brands?.some((brand) => /chromium/i.test(brand.brand)));
  const desktop = !uad?.mobile && media("(hover: hover) and (pointer: fine)");
  const nav = navigator as Navigator & { deviceMemory?: number };
  const capable = (nav.deviceMemory ?? 8) >= 4 && (navigator.hardwareConcurrency ?? 8) >= 4;
  return chromium && desktop && capable ? "refract" : "frosted";
}

type Ctx = {
  pref: GlassPref;
  tier: GlassTier;
  motion: MotionPref;
  density: DensityPref;
  setPref: (value: GlassPref) => void;
  setMotion: (value: MotionPref) => void;
  setDensity: (value: DensityPref) => void;
};
const GlassCtx = createContext<Ctx>({
  pref: "auto",
  tier: "solid",
  motion: "system",
  density: "comfortable",
  setPref: () => {},
  setMotion: () => {},
  setDensity: () => {},
});
export const useGlass = () => useContext(GlassCtx);

export function GlassProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<GlassPref>(() => readChoice(GLASS_KEY, ["auto", "frosted", "solid"] as const, "auto"));
  const [motion, setMotionState] = useState<MotionPref>(() => readChoice(MOTION_KEY, ["system", "reduce"] as const, "system"));
  const [density, setDensityState] = useState<DensityPref>(() => readChoice(DENSITY_KEY, ["comfortable", "compact"] as const, "comfortable"));
  const [tier, setTier] = useState<GlassTier>(() => resolveTier(pref));

  useEffect(() => {
    const recompute = () => setTier(resolveTier(pref));
    recompute();
    const lists = QUERIES.map((query) => matchMedia(query));
    lists.forEach((listener) => listener.addEventListener("change", recompute));
    return () => lists.forEach((listener) => listener.removeEventListener("change", recompute));
  }, [pref]);

  useEffect(() => {
    document.documentElement.dataset.glass = tier;
    document.documentElement.dataset.motion = motion === "reduce" || media("(prefers-reduced-motion: reduce)") ? "reduce" : "full";
    document.documentElement.dataset.density = density;
  }, [tier, motion, density]);

  useEffect(() => bindPointerLight(document.body), []);

  const setPref = useCallback((value: GlassPref) => {
    try { localStorage.setItem(GLASS_KEY, value); } catch {}
    setPrefState(value);
  }, []);
  const setMotion = useCallback((value: MotionPref) => {
    try { localStorage.setItem(MOTION_KEY, value); } catch {}
    setMotionState(value);
  }, []);
  const setDensity = useCallback((value: DensityPref) => {
    try { localStorage.setItem(DENSITY_KEY, value); } catch {}
    setDensityState(value);
  }, []);
  const value = useMemo(() => ({ pref, tier, motion, density, setPref, setMotion, setDensity }), [pref, tier, motion, density, setPref, setMotion, setDensity]);
  return <GlassCtx.Provider value={value}>{children}</GlassCtx.Provider>;
}
