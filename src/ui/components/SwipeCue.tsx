import type { CSSProperties } from "react";
import { DIRS, type Dir } from "../../core/types";
import s from "./SwipeCue.module.css";

const WIDTH = 342, HEIGHT = 150;
/** Icône « hand-pointing » (remplie) de Phosphor Icons, licence MIT, phosphoricons.com. */
const HAND =
  "M224 104v50.93c0 46.2-36.85 84.55-83 85.06a83.7 83.7 0 0 1-60.4-24.59C58.79 192.33 34.15 136 34.15 136a16 16 0 0 1 6.53-22.23c7.66-4 17.1-.84 21.4 6.62l21 36.44a6.09 6.09 0 0 0 6 3.09h.12a8.19 8.19 0 0 0 6.8-8.18V32a16 16 0 0 1 16.77-16c8.61.4 15.23 7.82 15.23 16.43V104a8 8 0 0 0 8.53 8a8.17 8.17 0 0 0 7.47-8.25V88a16 16 0 0 1 16.77-16c8.61.4 15.23 7.82 15.23 16.43V112a8 8 0 0 0 8.53 8a8.17 8.17 0 0 0 7.47-8.25v-7.28c0-8.61 6.62-16 15.23-16.43A16 16 0 0 1 224 104";

/** Le geste du prochain dash, en boucle : un trait qui s'étire sous une main. `dir` null = place réservée, vide. */
export function SwipeCue({ dir }: { dir: Dir | null }) {
  const [dr, dc] = dir ? DIRS[dir] : [0, 0];
  const length = dc ? 150 : 74;
  const x1 = WIDTH / 2 - (dc * length) / 2, y1 = 50 - (dr * length) / 2;
  const line = { x1, y1, x2: x1 + dc * length, y2: y1 + dr * length };
  return (
    <svg className={s.cue} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      {dir && (
        <g key={dir} data-cue={dir}>
          <line className={s.rail} {...line} />
          <line className={s.stroke} {...line} pathLength={100} />
          <g transform={`translate(${x1} ${y1})`}>
            <g className={s.hand} style={{ "--dx": `${dc * length}px`, "--dy": `${dr * length}px` } as CSSProperties}>
              <path transform="scale(0.27) translate(-108 -34)" d={HAND} />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}
