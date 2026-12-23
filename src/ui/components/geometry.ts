import type { Grid } from "../../core/types";

/** Largeur interne du plateau (viewBox) sur son plus grand côté. Le SVG s'adapte ensuite à son conteneur. */
export const BOARD_SIZE = 350;

/** Le pas (distance entre deux centres de cases) et la place de chaque case : elles vont jusqu'au bord. */
export function boardGeometry(grid: Grid) {
  const rows = grid.length, cols = grid[0].length;
  const pitch = BOARD_SIZE / Math.max(rows, cols);
  return { pitch, width: cols * pitch, height: rows * pitch, x: (c: number) => (c + 0.5) * pitch, y: (r: number) => (r + 0.5) * pitch };
}
