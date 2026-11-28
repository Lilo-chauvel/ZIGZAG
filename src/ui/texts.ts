import type { Difficulty } from "../core/types";

/**
 * Tout le vocabulaire affiché. Registre arcade : les « cris » en capitales
 * (titres, résultats, boutons), les consignes en français.
 */
export const T = {
  game: "ZIGZAP",
  tagline: "Dash jusqu'au mur. Remplis toute la grille.",
  difficulty: "DIFFICULTÉ",
  difficulties: { facile: "EASY", normal: "NORMAL", difficile: "HARD" } as Record<Difficulty, string>,
  difficultyDetail: {
    facile: "5 × 5 · environ 20 cases",
    normal: "7 × 7 · environ 38 cases",
    difficile: "9 × 9 · environ 56 cases",
  } as Record<Difficulty, string>,

  start: "START",
  highScores: "HISTORIQUE",
  menu: "Menu",
  backToHistory: "Historique",
  review: "REVOIR",
  stage: (seed: number) => `STAGE #${String(seed).padStart(3, "0")}`,

  placement: "Choisis ta case de départ aux flèches ou à la souris.",
  placementTouch: "Touche une case pour y poser ton départ.",
  moveCursor: "Choisir",
  playing: "Choisis une direction : tu dashes jusqu'au mur.",
  playingTouch: "Glisse sur la grille ou touche une flèche : tu dashes jusqu'au mur.",
  changeStart: "Clique une autre case pour déplacer ton départ.",
  changeStartTouch: "Touche une autre case pour déplacer ton départ.",
  rewind: "REWIND",
  retry: "RETRY",
  nextStage: "NEXT STAGE",
  solve: "SOLVE",
  solving: "Résolution automatique…",
  solutionOf: (k: number, total: number, complete: boolean) => `SOLUTION ${k} / ${total}${complete ? "" : "+"}`,
  prevSolution: "Solution précédente",
  nextSolution: "Solution suivante",

  gameOver: "GAME OVER",
  gameOverBody: (left: number) => `Plus aucun dash possible. Il restait ${left} case${left > 1 ? "s" : ""}.`,
  clear: "CLEAR!",
  perfect: "PERFECT!",
  solved: "SOLVED",
  clearBody: (cells: number, dashes: number, min: number) =>
    dashes <= min ? `${cells} cases en ${dashes} dashs : le minimum !` : `${cells} cases en ${dashes} dashs (minimum ${min})`,
  solutionsLabel: "SOLUTIONS",
  newFind: "NOUVELLE !",
  alreadyFound: "DÉJÀ TROUVÉE",

  dashes: (n: number) => `${n} dashs`,
  /** Compteur « trouvées / total » ; « + » si l'énumération a été plafonnée. */
  fraction: (found: number, total: number, complete: boolean) => `${found} / ${total}${complete ? "" : "+"}`,
  ofSolutions: (found: number, total: number, complete: boolean) =>
    total === 1 && complete ? "solution unique" : `${found} / ${total}${complete ? "" : "+"} solutions`,
  replay: "Revoir le stage",
  missAbandon: (left: number) => `GAME OVER · reste ${left}`,
  missSolve: "SOLVED",
  empty: (d: Difficulty) => `Aucun stage ${T.difficulties[d]} joué pour l'instant. Termine un stage pour le voir ici.`,
};
