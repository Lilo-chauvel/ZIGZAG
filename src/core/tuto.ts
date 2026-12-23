import { availableDirs, dirsOf, newGame, reduce, type GameState } from "./game";
import { replay, solve } from "./grid";
import { failsAttempt, HINT_AFTER, levelOf, reduceLevel, type LevelAction, type LevelState } from "./level";
import type { Cell, Dir, Grid } from "./types";

/** Partie de tuto, départ déjà posé. Difficulté et graine ne servent qu'au Palmarès : un tuto n'y entre jamais. */
const tutoGame = (grid: Grid, start: Cell) => reduce(newGame(grid, "facile", 0), { type: "placer", cell: start, now: 0 });

/** Tuto 1. Depuis ce coin, tous les chemins remplissent la grille : impossible de se bloquer. */
export const newTuto1 = (): GameState => tutoGame(["...", "...", "..."], [0, 0]);

/** Dash à montrer au joueur : vers la droite si possible (le geste le plus naturel), sinon le premier jouable. */
export function tuto1Cue(s: GameState): Dir | null {
  const dirs = availableDirs(s);
  return dirs.includes("droite") ? "droite" : (dirs[0] ?? null);
}

const TUTO2_GRID: Grid = ["#...", "#.#.", "....", "...."];
const TUTO2_START: Cell = [1, 1];
/** Seule façon de remplir la grille depuis ce départ (vérifié dans les tests). */
const TUTO2_SOLUTION = { start: TUTO2_START, moves: solve(TUTO2_GRID, { startAt: TUTO2_START }).solution!.moves };
/** Case d'arrivée, montrée au joueur : la dernière de la solution. */
export const TUTO2_GOAL: Cell = replay(TUTO2_GRID, TUTO2_SOLUTION).at(-1)!;

/** Tuto 2 : le joueur cherche seul, une aide lui est proposée après 3 essais ratés. */
export interface Tuto2State {
  game: GameState;
  attempts: number;
  /** Dash montré par Indice, jusqu'au prochain geste. */
  cue: Dir | null;
}

export type Tuto2Action = { type: "glisser"; dir: Dir; now: number } | { type: "recommencer" } | { type: "indice" };

export const newTuto2 = (): Tuto2State => ({ game: tutoGame(TUTO2_GRID, TUTO2_START), attempts: 0, cue: null });

export const canHintTuto2 = (s: Tuto2State) => s.attempts >= HINT_AFTER;

export function reduceTuto2(s: Tuto2State, a: Tuto2Action): Tuto2State {
  if (s.game.phase === "gagné") return s;
  switch (a.type) {
    case "glisser": {
      const game = reduce(s.game, a);
      if (game === s.game) return s;
      return { game, attempts: s.attempts + (failsAttempt(s.game, a, game) ? 1 : 0), cue: null };
    }
    case "recommencer": {
      // Le départ reste posé : on revient au début, pas au placement.
      const { game } = newTuto2();
      return { game, attempts: s.attempts + (failsAttempt(s.game, a, game) ? 1 : 0), cue: null };
    }
    case "indice": {
      if (!canHintTuto2(s)) return s;
      const played = dirsOf(s.game), { moves } = TUTO2_SOLUTION;
      // Hors du bon chemin, il faut repartir du départ pour que le geste montré mène à l'arrivée.
      if (played.some((d, i) => d !== moves[i])) return { ...reduceTuto2(s, { type: "recommencer" }), cue: moves[0] };
      return { ...s, cue: moves[played.length] };
    }
  }
}

const TUTO3_GRID: Grid = [".....", ".....", ".....", ".###.", "....."];

/** Tuto 3 : un vrai niveau sur une grille fixe. Le joueur pose son départ, et Indice joue une solution après 3 essais ratés. */
export const newTuto3 = (): LevelState => levelOf(newGame(TUTO3_GRID, "facile", 0));

export function reduceTuto3(s: LevelState, a: LevelAction): LevelState {
  const next = reduceLevel(s, a);
  // Rien n'est enregistré ici : après Indice, Recommencer rend vraiment la main, et la victoire compte.
  return a.type === "recommencer" && next.assisted && !next.solving ? { ...next, assisted: false } : next;
}
