import { solutionKey, type Miss, type Outcome, type Win } from "../core/level";
import type { Cell, Difficulty, Dir } from "../core/types";
import { read, write } from "./storage";

const KEY = "snake-like/palmares/v1";
const MISS_KEY = "snake-like/echecs/v1";

export function allWins(): Win[] {
  const v = read<unknown>(KEY, []);
  return Array.isArray(v) ? (v as Win[]) : [];
}

export function addWin(win: Win) {
  write(KEY, [win, ...allWins()].slice(0, 500));
}

export function list(difficulty: Difficulty): Win[] {
  return allWins().filter((w) => w.difficulty === difficulty);
}

/** Ce niveau est-il déjà réussi ? */
export const hasWon = (difficulty: Difficulty, seed: number) => list(difficulty).some((w) => w.seed === seed);

/** Niveaux non réussis : listés dans l'historique, à part des victoires. */
export function allMisses(): Miss[] {
  const v = read<unknown>(MISS_KEY, []);
  return Array.isArray(v) ? (v as Miss[]) : [];
}

export function addMiss(miss: Miss) {
  write(MISS_KEY, [miss, ...allMisses()].slice(0, 500));
}

export function listMisses(difficulty: Difficulty): Miss[] {
  return allMisses().filter((m) => m.difficulty === difficulty);
}

// Solutions différentes trouvées par le joueur, par niveau : « 3 / 12 solutions ».
// Rejouer un niveau déjà réussi (mode revoir) n'ajoute rien à l'historique, seulement ici.
const FOUND_KEY = "snake-like/solutions/v1";
const stageKey = (difficulty: Difficulty, seed: number) => `${difficulty}-${seed}`;

function readFound(): Record<string, string[]> {
  const v = read<unknown>(FOUND_KEY, {});
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, string[]>) : {};
}

/** Solutions trouvées sur un niveau (hors Indice), y compris celles des victoires d'avant ce compteur. */
export function foundSolutions(difficulty: Difficulty, seed: number): Set<string> {
  const own = readFound()[stageKey(difficulty, seed)];
  const fromWins = list(difficulty)
    .filter((w) => w.seed === seed && w.start && w.dirs)
    .map((w) => solutionKey(w.start!, w.dirs!));
  return new Set([...(Array.isArray(own) ? own : []), ...fromWins]);
}

/** Note une solution trouvée ; renvoie true si elle est nouvelle pour ce niveau. */
export function addFoundSolution(difficulty: Difficulty, seed: number, start: Cell, dirs: Dir[]): boolean {
  const key = solutionKey(start, dirs);
  const known = foundSolutions(difficulty, seed);
  if (known.has(key)) return false;
  const all = readFound();
  write(FOUND_KEY, { ...all, [stageKey(difficulty, seed)]: [...known, key] });
  return true;
}

/** Enregistre ce que le moteur a décidé à la fin d'une partie. */
export function saveOutcome(difficulty: Difficulty, seed: number, { win, miss, solution }: Outcome) {
  if (solution) addFoundSolution(difficulty, seed, solution.start, solution.moves);
  if (win) addWin(win);
  if (miss) addMiss(miss);
}

const PREF_KEY = "snake-like/difficulte/v1";
export const lastDifficulty = (): Difficulty | null => read<Difficulty | null>(PREF_KEY, null);
export const saveDifficulty = (d: Difficulty) => write(PREF_KEY, d);
