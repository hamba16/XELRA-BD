import { useEffect, type ReactNode } from "react";
import type { Division } from "../data";

export type Section = "corporate" | "engineering" | "asset";
export const sectionForDivision = (division: Division): Section =>
  division === "ENG" ? "engineering" : division === "AMG" ? "asset" : "corporate";

/** The two halves of the Dreniak mark drawn large behind the glass: Engineering red from the left,
    Asset Management blue from the right. Decorative only; hidden for high contrast, forced colours and print. */
export function DreniakArcs() {
  return (
    <svg className="dreniak-arcs" viewBox="0 0 1440 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <g className="arcs-eng">
        <path d="M248 952 A140 140 0 0 1 450 879" strokeWidth={18} pathLength={100} />
        <path d="M183 928 A210 210 0 0 1 485 818" strokeWidth={17} pathLength={100} />
        <path d="M117 904 A280 280 0 0 1 520 758" strokeWidth={16} pathLength={100} />
        <path d="M51 880 A350 350 0 0 1 555 697" strokeWidth={15} pathLength={100} />
        <path d="M-15 856 A420 420 0 0 1 590 636" strokeWidth={14} pathLength={100} />
        <path d="M-80 832 A490 490 0 0 1 625 576" strokeWidth={13} pathLength={100} />
        <path d="M-146 808 A560 560 0 0 1 660 515" strokeWidth={12} pathLength={100} />
      </g>
      <g className="arcs-amg">
        <path d="M1230 879 A140 140 0 0 1 1432 952" strokeWidth={18} pathLength={100} />
        <path d="M1195 818 A210 210 0 0 1 1497 928" strokeWidth={17} pathLength={100} />
        <path d="M1160 758 A280 280 0 0 1 1563 904" strokeWidth={16} pathLength={100} />
        <path d="M1125 697 A350 350 0 0 1 1629 880" strokeWidth={15} pathLength={100} />
        <path d="M1090 636 A420 420 0 0 1 1695 856" strokeWidth={14} pathLength={100} />
        <path d="M1055 576 A490 490 0 0 1 1760 832" strokeWidth={13} pathLength={100} />
        <path d="M1020 515 A560 560 0 0 1 1826 808" strokeWidth={12} pathLength={100} />
      </g>
    </svg>
  );
}

export function SectionScope({ division, children, arcs = false }: { division: Division; children: ReactNode; arcs?: boolean }) {
  const section = sectionForDivision(division);
  useEffect(() => {
    document.documentElement.dataset.section = section;
  }, [section]);
  return <div className="app-canvas glass-app" data-section={section} data-arcs={arcs ? "true" : undefined}>{arcs && <DreniakArcs />}{children}</div>;
}
