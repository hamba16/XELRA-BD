import { SplitMark, type Lens } from '../../../../packages/lab/src/ui/LensSwitcher';

export function LensMark({ lens, canSee }: { lens: Lens; canSee: Record<'eng' | 'amg', boolean> }) {
  return <span className="lens-identity" data-lens={lens}><SplitMark lens={lens} canSee={canSee} size={44} /></span>;
}
