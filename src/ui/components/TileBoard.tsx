import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { Phase } from "../../core/game";
import { DIRS, isOpen, type Cell, type Dir, type Grid } from "../../core/types";
import { T } from "../texts";
import { Adventurer, type Look } from "./Adventurer";
import { boardGeometry } from "./geometry";
import { BERRIES, BUSH, GROUNDS } from "./tileArt";
import s from "./TileBoard.module.css";

/** Une case est dessinée sur 100 unités ; elle déborde un peu pour ne laisser aucun jour avec ses voisines. */
const TILE = { x: -50.5, y: -50.5, width: 101, height: 101 };
/** La case réagit quand le personnage passe la limite entre deux cases, pas quand il part. */
const REACT_AT = 0.4;

/** Largeur d'un rebord. */
const RIM = 7;

/**
 * Rebords d'une case du chemin fini : un sur chaque côté que le chemin ne traverse pas, et un petit carré dans l'angle
 * d'un virage. De case en case, ils forment un couloir : le chemin se lit encore quand tout est vert.
 */
function rims(cell: Cell, before: Cell | undefined, after: Cell | undefined) {
  const open = (dir: Dir) => [before, after].some((n) => n && n[0] === cell[0] + DIRS[dir][0] && n[1] === cell[1] + DIRS[dir][1]);
  const up = open("haut"), down = open("bas"), left = open("gauche"), right = open("droite");
  const a = -50.5, b = 50.5, k = b - RIM;
  return [
    !up && `M${a} ${a}H${b}V${-k}H${a}Z`,
    !down && `M${a} ${k}H${b}V${b}H${a}Z`,
    !left && `M${a} ${a}H${-k}V${b}H${a}Z`,
    !right && `M${k} ${a}H${b}V${b}H${k}Z`,
    up && left && `M${a} ${a}H${-k}V${-k}H${a}Z`,
    up && right && `M${k} ${a}H${b}V${-k}H${k}Z`,
    down && left && `M${a} ${k}H${-k}V${b}H${a}Z`,
    down && right && `M${k} ${k}H${b}V${b}H${k}Z`,
  ]
    .filter(Boolean)
    .join("");
}

/** Choisit le dessin d'une case d'après sa position : varié, mais toujours pareil pour une même grille. */
const variant = (r: number, c: number) => (r * 7 + c * 13 + r * c * 5) % 11;

export interface TileBoardProps {
  grid: Grid;
  /** Chemin jusqu'à la case où se trouve le personnage, ou vers laquelle il court. */
  path: readonly Cell[];
  /** Les cases d'index ≤ greenUpTo sont vertes. Le départ (0) l'est toujours. */
  greenUpTo?: number;
  phase: Phase;
  /** Direction du regard ; null = face au joueur. */
  facing?: Dir | null;
  running?: boolean;
  /** Durée d'une case pendant la course (ms). */
  stepMs?: number;
  /** Arrivée à montrer (tuto 2) : un anneau pointillé. */
  goal?: Cell | null;
  /** Départ pas encore posé : le personnage attend sur cette case, dans un anneau qui pulse. */
  ghost?: Cell | null;
  /** Mots écrits sur des cases, pour désigner leur voisine (tuto 2). */
  labels?: readonly { cell: Cell; text: string }[];
  onCellClick?: (c: Cell) => void;
  onCellHover?: (c: Cell) => void;
  /** Miniature de l'Historique : pas de personnage ni de texture, le trajet est tracé avec un point sur le départ. */
  mini?: boolean;
  /** Nom accessible, « Grille 5 × 5 » par défaut. */
  label?: string;
}

/** Plateau clair : des cases-chemins qui s'enfoncent sous le personnage et gardent sa couleur. */
export const TileBoard = forwardRef<SVGSVGElement, TileBoardProps>(function TileBoard(
  { grid, path, greenUpTo = 0, phase, facing = null, running = false, stepMs = 0, goal, ghost, labels = [], onCellClick, onCellHover, mini = false, label },
  ref,
) {
  const { pitch, width, height, x, y } = boardGeometry(grid);
  const rows = grid.length, cols = grid[0].length;
  const won = phase === "gagné", stuck = phase === "bloqué";
  const order = new Map(path.map(([r, c], i) => [`${r},${c}`, i]));
  const head = path.at(-1) ?? ghost;

  const tone = (i: number | undefined) => {
    if (i === undefined) return s.free;
    if (i === 0 || won || i <= greenUpTo) return s.green;
    return stuck && i === path.length - 1 ? s.stuck : s.trail;
  };

  // Ligne par ligne : une case enfoncée passe sous celle du dessous.
  const tiles: ReactNode[] = [], edges: ReactNode[] = [], seams: ReactNode[] = [], bushes: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r},${c}`, v = variant(r, c), open = isOpen(grid, r, c);
      const at = `translate(${x(c)} ${y(r)}) scale(${pitch / 100})`;
      if (r === rows - 1) edges.push(<rect key={key} className={open ? s.edge : s.bushEdge} transform={at} x={-50.5} y={50} width={101} height={11} />);
      if (!open) {
        tiles.push(<rect key={key} className={s.bushGround} transform={at} {...TILE} />);
        bushes.push(
          <g key={key} transform={v % 2 ? `${at} scale(-1 1)` : at}>
            {BUSH}
            {v % 4 === 1 && !mini && BERRIES}
          </g>,
        );
        continue;
      }
      const i = order.get(key);
      const pressed = !mini && head?.[0] === r && head?.[1] === c;
      tiles.push(
        <g
          key={key}
          data-cell={key}
          className={[tone(i), onCellClick ? s.touchable : ""].join(" ")}
          transform={at}
          onClick={onCellClick && (() => onCellClick([r, c]))}
          onPointerEnter={onCellHover && (() => onCellHover([r, c]))}
        >
          <rect className={s.wall} {...TILE} />
          <g className={[s.top, pressed ? s.pressed : ""].join(" ")}>
            <rect className={s.face} {...TILE} />
            {!mini && GROUNDS[v % GROUNDS.length]}
            {/* Avec le repassage en vert, case par case. */}
            {!mini && i !== undefined && (won || (greenUpTo > 0 && i <= greenUpTo)) && <path className={s.rims} d={rims([r, c], path[i - 1], path[i + 1])} />}
          </g>
        </g>,
      );
      const left = x(c) - pitch / 2, top = y(r) - pitch / 2;
      if (isOpen(grid, r, c + 1)) seams.push(<path key={`v${key}`} d={`M${left + pitch} ${top}v${pitch}`} />);
      if (isOpen(grid, r + 1, c)) seams.push(<path key={`h${key}`} d={`M${left} ${top + pitch}h${pitch}`} />);
    }
  }

  const look: Look = stuck ? "bloqué" : won || greenUpTo > 0 ? "gagné" : (facing ?? "bas");
  const timing = { "--tile-delay": `${running ? Math.round(stepMs * REACT_AT) : 0}ms` } as CSSProperties;

  return (
    <svg ref={ref} className={s.board} style={timing} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label ?? T.board(cols, rows)}>
      {tiles}
      {edges}
      <g className={s.seams}>{seams}</g>
      {bushes}
      {mini && path.length > 0 && (
        <g className={won ? s.routeWon : s.route}>
          <polyline points={path.map(([r, c]) => `${x(c)},${y(r)}`).join(" ")} strokeWidth={pitch * 0.16} />
          <circle cx={x(path[0][1])} cy={y(path[0][0])} r={pitch * 0.24} />
        </g>
      )}
      {goal && (
        <circle className={s.goal} data-goal={goal.join()} cx={x(goal[1])} cy={y(goal[0])} r={pitch * 0.26} strokeWidth={pitch * 0.06} strokeDasharray={`${pitch * 0.103} ${pitch * 0.069}`} />
      )}
      {ghost && !path.length && (
        <circle className={s.ghost} data-ghost={ghost.join()} cx={x(ghost[1])} cy={y(ghost[0])} r={pitch * 0.44} strokeWidth={pitch * 0.06} />
      )}
      {head && !mini && (
        <g
          className={s.hero}
          style={{
            transform: `translate(${x(head[1])}px, ${y(head[0]) + pitch * 0.27}px) scale(${pitch * 0.012})`,
            transition: running ? `transform ${stepMs}ms linear` : undefined,
          }}
        >
          <Adventurer look={look} running={running} />
        </g>
      )}
      {labels.map(({ cell: [r, c], text }) => (
        <text key={text} className={s.label} x={x(c)} y={y(r) + pitch * 0.08}>
          {text}
        </text>
      ))}
    </svg>
  );
});
