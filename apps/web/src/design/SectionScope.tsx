import { useEffect, type ReactNode } from "react";
import type { Division } from "../data";

export type Section = "corporate" | "engineering" | "asset";
export const sectionForDivision = (division: Division): Section =>
  division === "ENG" ? "engineering" : division === "AMG" ? "asset" : "corporate";

/** The two halves of the Dreniak mark, drawn large behind the page: red arcs from the left, navy from the right. */
function DreniakArcs() {
  return <svg className="dreniak-arcs" viewBox="0 0 1440 980" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <g className="arcs-eng"><path d="M128 932 A140 140 0 0 1 330 859" stroke="#991923" strokeWidth={18} /><path d="M63 908 A210 210 0 0 1 365 798" stroke="#991923" strokeWidth={17} /><path d="M-3 884 A280 280 0 0 1 400 738" stroke="#991923" strokeWidth={16} /><path d="M-69 860 A350 350 0 0 1 435 677" stroke="#991923" strokeWidth={15} /><path d="M-135 836 A420 420 0 0 1 470 616" stroke="#991923" strokeWidth={14} /><path d="M-200 812 A490 490 0 0 1 505 556" stroke="#991923" strokeWidth={13} /><path d="M-266 788 A560 560 0 0 1 540 495" stroke="#991923" strokeWidth={12} /></g>
    <g className="arcs-amg"><path d="M1170 859 A140 140 0 0 1 1372 932" stroke="#0d3251" strokeWidth={18} /><path d="M1135 798 A210 210 0 0 1 1437 908" stroke="#0d3251" strokeWidth={17} /><path d="M1100 738 A280 280 0 0 1 1503 884" stroke="#0d3251" strokeWidth={16} /><path d="M1065 677 A350 350 0 0 1 1569 860" stroke="#0d3251" strokeWidth={15} /><path d="M1030 616 A420 420 0 0 1 1635 836" stroke="#0d3251" strokeWidth={14} /><path d="M995 556 A490 490 0 0 1 1700 812" stroke="#0d3251" strokeWidth={13} /><path d="M960 495 A560 560 0 0 1 1766 788" stroke="#0d3251" strokeWidth={12} /></g>
  </svg>;
}
export function SectionScope({ division, children, arcs = false }: { division: Division; children: ReactNode; arcs?: boolean }) {
  const section = sectionForDivision(division);
  useEffect(() => {
    document.documentElement.dataset.section = section;
  }, [section]);
  return <div className="app-canvas" data-section={section} data-arcs={arcs ? "true" : undefined}><div className="canvas-art" aria-hidden="true"><i className="art-eng" /><i className="art-asset" /><i className="art-corp" /></div>{arcs && <DreniakArcs />}{children}</div>;
}
