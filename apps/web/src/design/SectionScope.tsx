import { useEffect, type ReactNode } from "react";
import type { Division } from "../data";
import './canvas-art.css';

export type Section = "corporate" | "engineering" | "asset";
export const sectionForDivision = (division: Division): Section =>
  division === "ENG" ? "engineering" : division === "AMG" ? "asset" : "corporate";

export function SectionScope({ division, children }: { division: Division; children: ReactNode }) {
  const section = sectionForDivision(division);
  useEffect(() => {
    document.documentElement.dataset.section = section;
  }, [section]);
  return <div className="app-canvas" data-section={section}><div className="canvas-art" aria-hidden="true"><i className="art-eng" /><i className="art-asset" /><i className="art-corp" /></div>{children}</div>;
}
