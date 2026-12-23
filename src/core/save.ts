import { dirsOf, reduce, type GameState } from "./game";
import type { LevelState } from "./level";
import type { Tuto2State } from "./tuto";
import { DIR_NAMES, type Cell, type Dir } from "./types";

// Partie en cours, sous une forme courte à garder sur le téléphone. On garde les
// dashs joués, pas les cases : reprendre, c'est les rejouer avec les règles du jeu.
// Une sauvegarde abîmée, ou qui ne va plus avec la grille, donne une partie neuve.

interface SavedGame {
  start: Cell | null;
  dirs: Dir[];
  rewinds: number;
  startedAt: number | null;
  endedAt: number | null;
}

/** Ce qu'un niveau garde en plus de sa partie. Le reste (solutions trouvées, niveau déjà réussi) est dans l'Historique. */
type SavedLevel = { game: SavedGame } & Pick<LevelState, "attempts" | "solving" | "solIndex" | "assisted" | "solveRecorded" | "shown" | "findStatus">;
type SavedTuto2 = { game: SavedGame } & Pick<Tuto2State, "attempts" | "cue">;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isTime = (v: unknown) => v === null || Number.isFinite(v);
const isDir = (v: unknown) => DIR_NAMES.includes(v as Dir);
const isDirs = (v: unknown) => Array.isArray(v) && v.every(isDir);
const isCell = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every(isCount);

const isSavedGame = (v: unknown): v is SavedGame =>
  isObject(v) && (v.start === null || isCell(v.start)) && isDirs(v.dirs) && isCount(v.rewinds) && isTime(v.startedAt) && isTime(v.endedAt);

const isSavedLevel = (v: unknown): v is SavedLevel =>
  isObject(v) &&
  isSavedGame(v.game) &&
  isCount(v.attempts) &&
  (v.solving === null || isDirs(v.solving)) &&
  isCount(v.solIndex) &&
  typeof v.assisted === "boolean" &&
  typeof v.solveRecorded === "boolean" &&
  Array.isArray(v.shown) &&
  v.shown.every((key) => typeof key === "string") &&
  [null, "new", "already", "seen"].includes(v.findStatus as LevelState["findStatus"]);

const isSavedTuto2 = (v: unknown): v is SavedTuto2 => isObject(v) && isSavedGame(v.game) && isCount(v.attempts) && (v.cue === null || isDir(v.cue));

export const saveGame = (s: GameState): SavedGame => ({
  start: s.path[0] ?? null,
  dirs: dirsOf(s),
  rewinds: s.rewinds,
  startedAt: s.startedAt,
  endedAt: s.endedAt,
});

/** Rejoue la sauvegarde sur une partie neuve ; null si un des dashs n'est pas jouable. */
function replayGame(fresh: GameState, { start, dirs, rewinds, startedAt, endedAt }: SavedGame): GameState | null {
  if (!start) return dirs.length === 0 ? fresh : null;
  const now = endedAt ?? startedAt ?? 0;
  let s = reduce(fresh, { type: "placer", cell: start, now });
  if (s.path[0]?.join() !== start.join()) return null;
  for (const [i, dir] of dirs.entries()) {
    s = reduce(s, { type: "glisser", dir, now });
    if (s.moveEnds.length !== i + 1) return null;
  }
  return { ...s, rewinds, startedAt };
}

/** Reprend une partie sauvegardée ; `fresh` (partie neuve sur la même grille) si c'est impossible. */
export const restoreGame = (fresh: GameState, saved: unknown): GameState => (isSavedGame(saved) && replayGame(fresh, saved)) || fresh;

export const saveLevel = ({ game, attempts, solving, solIndex, assisted, solveRecorded, shown, findStatus }: LevelState): SavedLevel => ({
  game: saveGame(game),
  attempts,
  solving,
  solIndex,
  assisted,
  solveRecorded,
  shown,
  findStatus,
});

/** Reprend un niveau. `outcome` reste vide : ce qui était à enregistrer l'a déjà été. */
export function restoreLevel(fresh: LevelState, saved: unknown): LevelState {
  if (!isSavedLevel(saved) || (saved.solIndex > 0 && saved.solIndex >= fresh.all.solutions.length)) return fresh;
  const game = replayGame(fresh.game, saved.game);
  if (!game) return fresh;
  const { attempts, solving, solIndex, assisted, solveRecorded, shown, findStatus } = saved;
  return { ...fresh, game, attempts, solving, solIndex, assisted, solveRecorded, shown, findStatus };
}

export const saveTuto2 = ({ game, attempts, cue }: Tuto2State): SavedTuto2 => ({ game: saveGame(game), attempts, cue });

export function restoreTuto2(fresh: Tuto2State, saved: unknown): Tuto2State {
  const game = isSavedTuto2(saved) && replayGame(fresh.game, saved.game);
  return game ? { game, attempts: (saved as SavedTuto2).attempts, cue: (saved as SavedTuto2).cue } : fresh;
}
