import { dirsOf, newGame, reduce, type Action, type GameState } from "./game";
import { allSolutions, generate, type AllSolutions, type Solution } from "./grid";
import { cellKey, type Cell, type Difficulty, type Dir } from "./types";

// Un niveau, du premier essai jusqu'à ce qu'on le quitte. `game.ts` ne connaît
// qu'une partie à la fois ; ici se trouvent les règles qui courent sur plusieurs
// parties : essais ratés, Indice, Perfect, et ce qui doit être enregistré.

/** Nombre d'essais ratés avant de proposer Indice. */
export const HINT_AFTER = 3;

export interface Win {
  difficulty: Difficulty;
  seed: number;
  moves: number;
  /** Horodatage de la victoire (ms). */
  date: number;
  /** Chemin du joueur, pour la miniature. */
  start?: Cell;
  dirs?: Dir[];
}

/** Niveau non réussi : abandonné en cours de partie, ou résolu par Indice. */
export interface Miss {
  difficulty: Difficulty;
  seed: number;
  outcome: "abandon" | "solve";
  /** Cases restant à remplir au moment de l'abandon (0 si résolu). */
  left: number;
  date: number;
  start?: Cell;
  dirs?: Dir[];
}

/** Ligne de l'historique : niveau réussi, ou non (`miss`). */
export type Entry = { kind: "win"; win: Win } | { kind: "miss"; miss: Miss };

/** Une seule ligne par niveau, du plus récent au plus ancien : réussi l'emporte sur vu avec Indice, qui l'emporte sur pas fini. */
export function historyOf(wins: readonly Win[], misses: readonly Miss[]): Entry[] {
  const info = (e: Entry) => (e.kind === "win" ? { ...e.win, rank: 2 } : { ...e.miss, rank: e.miss.outcome === "solve" ? 1 : 0 });
  const best = new Map<string, Entry>();
  for (const e of [...wins.map((win) => ({ kind: "win" as const, win })), ...misses.map((miss) => ({ kind: "miss" as const, miss }))]) {
    const { difficulty, seed, rank, date } = info(e), key = `${difficulty}-${seed}`, known = best.get(key);
    const old = known && info(known);
    if (!old || rank > old.rank || (rank === old.rank && date > old.date)) best.set(key, e);
  }
  return [...best.values()].sort((a, b) => info(b).date - info(a).date);
}

/** Ce qu'une fin de partie ajoute à la sauvegarde. Le moteur le dit, l'app l'enregistre. */
export interface Outcome {
  win?: Win;
  miss?: Miss;
  /** Solution trouvée pour la première fois sur ce niveau. */
  solution?: Solution;
}

export interface LevelState {
  game: GameState;
  /** Mode revoir : niveau rouvert depuis l'historique. */
  review: boolean;
  /** Mode revoir : le niveau est déjà réussi dans l'historique, le rejouer n'y change rien. */
  alreadyWon: boolean;
  /** Toutes les solutions du niveau, la plus courte d'abord. */
  all: AllSolutions;
  /** Essais ratés : blocage, ou Recommencer après au moins un dash. */
  attempts: number;
  /** Dashs qu'Indice doit encore jouer ; null quand le joueur a la main. */
  solving: Dir[] | null;
  /** Solution montrée par Indice (index dans `all.solutions`). */
  solIndex: number;
  /** La partie vient d'Indice : elle ne compte pas comme réussie. */
  assisted: boolean;
  /** Niveau déjà noté comme résolu par Indice : une seule fois par niveau. */
  solveRecorded: boolean;
  /** Mode revoir : solutions montrées par Indice ; les rejouer ne compte pas. */
  shown: readonly string[];
  /** Solutions différentes trouvées par le joueur (`solutionKey`). */
  found: readonly string[];
  /** Ce qu'était la solution de la dernière victoire. */
  findStatus: "new" | "already" | "seen" | null;
  /** À enregistrer pour la dernière partie finie : un nouvel objet à chaque fois. */
  outcome: Outcome | null;
}

export type LevelAction =
  | Action
  /** Montre la solution la plus courte, ou avec `delta` la précédente (-1) ou la suivante (+1), en boucle. */
  | { type: "indice"; delta?: number; now: number }
  /** Joue le dash suivant d'Indice, ou rend la main s'il n'en reste pas. */
  | { type: "dashIndice"; now: number };

/** Identifie une solution d'un niveau. Sert aussi de format de sauvegarde : ne pas le changer. */
export const solutionKey = (start: Cell, dirs: readonly Dir[]) => `${cellKey(start)}:${dirs.join(",")}`;

type LevelOptions = { review?: boolean; alreadyWon?: boolean; found?: Iterable<string> };

export const newLevel = (difficulty: Difficulty, seed: number, options?: LevelOptions): LevelState =>
  levelOf(newGame(generate(difficulty, seed).grid, difficulty, seed), options);

/** Niveau sur une partie déjà créée : sert aussi au tuto 3, dont la grille est fixe. */
export function levelOf(game: GameState, { review = false, alreadyWon = false, found = [] }: LevelOptions = {}): LevelState {
  return {
    game,
    review,
    alreadyWon,
    all: allSolutions(game.grid),
    attempts: 0,
    solving: null,
    solIndex: 0,
    assisted: false,
    solveRecorded: false,
    shown: [],
    found: [...found],
    findStatus: null,
    outcome: null,
  };
}

/** Cette action rate-t-elle l'essai ? Un blocage, ou Recommencer après au moins un dash (sans compter deux fois le même essai). */
export const failsAttempt = (before: GameState, a: Action, after: GameState) =>
  a.type === "recommencer" ? before.phase === "jeu" && before.moveEnds.length > 0 : after.phase === "bloqué" && before.phase !== "bloqué";

/** Indice est proposé après 3 essais ratés, ou tout de suite en mode revoir. */
export const canHint = (s: LevelState) => s.review || s.attempts >= HINT_AFTER;

/** Perfect seulement du premier coup : aucun essai raté avant, aucune annulation, aucune solution montrée. */
export const isPerfect = (s: LevelState) => s.attempts === 0 && s.game.rewinds === 0 && s.shown.length === 0;

const missOf = ({ game }: LevelState, outcome: Miss["outcome"], date: number): Miss => ({
  difficulty: game.difficulty,
  seed: game.seed,
  outcome,
  left: game.cells - game.path.length,
  date,
  start: game.path[0],
  dirs: dirsOf(game),
});

/** Niveau quitté maintenant : ce qu'il faut noter comme non réussi, ou null. */
export function missOnLeave(s: LevelState, now: number): Miss | null {
  if (s.review || s.solveRecorded || s.game.phase === "gagné" || s.game.path.length === 0) return null;
  return missOf(s, s.assisted ? "solve" : "abandon", now);
}

/** La partie vient d'être gagnée : décide si elle compte, et ce qu'il faut enregistrer. */
function settleWin(s: LevelState, now: number): LevelState {
  if (s.assisted) {
    if (s.alreadyWon || s.solveRecorded) return s;
    return { ...s, solveRecorded: true, outcome: { miss: missOf(s, "solve", now) } };
  }
  const { difficulty, seed, path, moveEnds } = s.game;
  const start = path[0], moves = dirsOf(s.game);
  const key = solutionKey(start, moves);
  if (s.shown.includes(key)) return { ...s, findStatus: "seen" };
  const isNew = !s.found.includes(key);
  // Mode revoir : une première réussite remplace l'échec dans l'historique ; ensuite, plus rien à noter.
  return {
    ...s,
    alreadyWon: s.alreadyWon || s.review,
    found: isNew ? [...s.found, key] : s.found,
    findStatus: isNew ? "new" : "already",
    outcome: {
      ...(isNew && { solution: { start, moves } }),
      ...(!s.alreadyWon && { win: { difficulty, seed, moves: moveEnds.length, date: now, start, dirs: moves } }),
    },
  };
}

/** Joue une action dans la partie en cours, et en tire les conséquences pour le niveau. */
function play(s: LevelState, a: Action): LevelState {
  const game = reduce(s.game, a);
  if (game === s.game) return s;
  const next = { ...s, game, attempts: s.attempts + (failsAttempt(s.game, a, game) ? 1 : 0) };
  if (game.phase === s.game.phase) return next;
  if (game.phase === "gagné") return settleWin(next, game.endedAt ?? 0);
  return next;
}

export function reduceLevel(s: LevelState, a: LevelAction): LevelState {
  switch (a.type) {
    case "indice": {
      const n = s.all.solutions.length;
      // Pendant une solution, on peut passer à une autre (`delta`), pas relancer la même.
      if ((s.solving && a.delta === undefined) || !canHint(s) || (s.game.phase === "gagné" && !s.assisted)) return s;
      if (n === 0 || (a.delta !== undefined && n === 1)) return s;
      const solIndex = a.delta === undefined ? 0 : (s.solIndex + a.delta + n) % n;
      const { start, moves } = s.all.solutions[solIndex];
      const key = solutionKey(start, moves);
      const fresh = reduce(s.game, { type: "recommencer" });
      return {
        ...s,
        game: reduce(fresh, { type: "placer", cell: start, now: a.now }),
        solving: moves,
        solIndex,
        assisted: true,
        shown: s.review && !s.shown.includes(key) ? [...s.shown, key] : s.shown,
      };
    }
    case "dashIndice": {
      if (!s.solving) return s;
      const [dir, ...rest] = s.solving;
      if (!dir || s.game.phase !== "jeu") return { ...s, solving: null };
      return play({ ...s, solving: rest }, { type: "glisser", dir, now: a.now });
    }
    case "recommencer": {
      if (s.solving) return s;
      const game = reduce(s.game, a);
      return {
        ...s,
        game,
        attempts: s.attempts + (failsAttempt(s.game, a, game) ? 1 : 0),
        // Mode revoir : après Indice, Recommencer rend la main au joueur (partie normale).
        assisted: s.assisted && !s.review,
      };
    }
    default:
      // Pendant Indice, le joueur n'a pas la main.
      return s.solving ? s : play(s, a);
  }
}
