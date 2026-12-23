import { availableDirs, newGame, reduce, type GameState } from "./game";
import type { Dir } from "./types";

/** Tuto 1, départ déjà posé. Depuis ce coin, tous les chemins remplissent la grille : impossible de se bloquer. */
export function newTuto1(): GameState {
  // Difficulté et graine ne servent qu'au Palmarès : un tuto n'y entre jamais.
  return reduce(newGame(["...", "...", "..."], "facile", 0), { type: "placer", cell: [0, 0], now: 0 });
}

/** Dash à montrer au joueur : vers la droite si possible (le geste le plus naturel), sinon le premier jouable. */
export function tuto1Cue(s: GameState): Dir | null {
  const dirs = availableDirs(s);
  return dirs.includes("droite") ? "droite" : (dirs[0] ?? null);
}
