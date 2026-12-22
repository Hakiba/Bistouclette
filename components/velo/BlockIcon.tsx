import type { ReactNode } from "react";
import type { BlockType } from "../../lib/velo";

const line = (x: number, y: number, width: number) => <rect x={x} y={y} width={width} height={2.5} rx={1.25} />;
const box = (x: number, y: number, width: number, height: number) => (
  <rect x={x} y={y} width={width} height={height} rx={2} opacity={0.4} />
);

/** Croquis de la mise en page de chaque bloc. */
const SKETCH: Record<BlockType, ReactNode> = {
  hero: <>{line(2, 7, 14)}{line(2, 12, 10)}{box(20, 3, 14, 18)}</>,
  stats: <>{box(2, 8, 7, 8)}{box(11, 8, 7, 8)}{box(20, 8, 7, 8)}{box(29, 8, 5, 8)}</>,
  text: <>{line(2, 4, 16)}{line(2, 10, 32)}{line(2, 15, 32)}{line(2, 20, 22)}</>,
  media: <>{box(2, 3, 15, 18)}{line(20, 7, 14)}{line(20, 12, 14)}{line(20, 17, 9)}</>,
  gallery: <>{box(2, 2, 15, 9)}{box(19, 2, 15, 9)}{box(2, 13, 15, 9)}{box(19, 13, 15, 9)}</>,
  cards: <>{box(2, 4, 10, 16)}{box(13, 4, 10, 16)}{box(24, 4, 10, 16)}</>,
  route: (
    <>
      {box(2, 2, 32, 20)}
      <path d='M7 17 C12 5 17 20 21 11 S28 7 30 6' fill='none' stroke='currentColor' strokeWidth={2.2} strokeLinecap='round' />
    </>
  ),
};

export default function BlockIcon({ type }: { type: BlockType }) {
  return (
    <svg viewBox='0 0 36 24' width={36} height={24} fill='currentColor' aria-hidden='true' style={{ flexShrink: 0 }}>
      {SKETCH[type]}
    </svg>
  );
}
