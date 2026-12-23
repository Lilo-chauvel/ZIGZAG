import type { Difficulty, Dir } from "../core/types";
import { phoneLang } from "./lang";

/**
 * Tout le vocabulaire affiché, en français, anglais et espagnol.
 * « dash » et « Perfect » sont gardés tels quels dans les trois langues ; tout le reste est traduit.
 * Le français sert de modèle : `Texts` oblige les autres langues à avoir exactement les mêmes textes.
 */
export type Lang = "fr" | "en" | "es";

/** Fractions « trouvées / total » ; « + » si l'énumération des solutions a été plafonnée. */
const fraction = (found: number, total: number, complete: boolean) => `${found} / ${total}${complete ? "" : "+"}`;
const levelNumber = (seed: number) => `#${String(seed).padStart(3, "0")}`;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const frDifficulties: Record<Difficulty, string> = { facile: "Facile", normal: "Normal", difficile: "Difficile" };
const frDirs: Record<Dir, string> = { haut: "le haut", bas: "le bas", gauche: "la gauche", droite: "la droite" };

const fr = {
  /** Pour `Intl` (dates). */
  locale: "fr-FR",
  game: "ZIGZAP",
  tagline: "Dash jusqu'au mur. Remplis toute la grille.",
  difficulty: "Difficulté",
  difficulties: frDifficulties,
  difficultyDetail: {
    facile: "5 × 5 · environ 20 cases",
    normal: "7 × 7 · environ 38 cases",
    difficile: "9 × 9 · environ 56 cases",
  } as Record<Difficulty, string>,

  /** Noms des touches du clavier. */
  keys: { space: "Espace", enter: "Entrée", escape: "Échap" },

  play: "Jouer",
  history: "Historique",
  menu: "Menu",
  review: "Revoir",
  level: (seed: number) => `Niveau ${levelNumber(seed)}`,
  board: (cols: number, rows: number) => `Grille ${cols} × ${rows}`,

  placement: "Choisis ta case de départ aux flèches ou à la souris.",
  placementTouch: "Touche une case pour y poser ton départ.",
  moveCursor: "Choisir",
  placeStart: "Poser le départ",
  playing: "Choisis une direction : tu dashes jusqu'au mur.",
  playingTouch: "Glisse sur la grille ou touche une flèche : tu dashes jusqu'au mur.",
  changeStart: "Clique une autre case pour déplacer ton départ.",
  changeStartTouch: "Touche une autre case pour déplacer ton départ.",
  dashTo: (d: Dir) => `Dash vers ${frDirs[d]}`,
  /** L'annulation se fait par le geste inverse du dernier dash ; `d` est ce geste. */
  undoTo: (d: Dir) => `Annuler le dernier dash (vers ${frDirs[d]})`,
  undoHint: (arrow: string) => `Touche ${arrow} : annule ton dernier dash.`,
  undoHintTouch: (d: Dir) => `Glisse vers ${frDirs[d]} pour annuler ton dernier dash.`,
  /** Consigne du tuto 1, affichée seulement si le joueur ne fait rien. */
  tutoSwipe: (d: Dir) => `Glisse ton doigt vers ${frDirs[d]}.`,
  tutoKey: (arrow: string) => `Appuie sur la flèche ${arrow}`,
  /** Tuto 2. */
  tutoFind: "Trouve le chemin !",
  tutoStart: "DÉPART →",
  tutoGoal: "ARRIVÉE ↓",
  tutoHelp: "Un coup de main ?",
  /** Au tuto 2, l'aide ne montre que le prochain dash : c'est un vrai indice, pas la solution. */
  tutoHint: "Indice",
  /** Tuto 3 : les règles, écrites sous la grille. */
  tutoPlay: "À toi de jouer !",
  tutoRulePlace: "Touche une case pour poser ton départ.",
  tutoRulePlaceKeys: (enter: string) => `Clique une case pour poser ton départ (ou flèches, puis ${enter}).`,
  tutoRuleDash: "Glisse ton doigt : tu dashes tout droit jusqu'à un bord, un buisson ou une case déjà passée.",
  tutoRuleDashKeys: "Appuie sur une flèche : tu dashes tout droit jusqu'à un bord, un buisson ou une case déjà passée.",
  tutoRuleFill: "Remplis toutes les cases pour gagner.",
  tutoEnd: "Tu connais les règles. Place aux vrais niveaux !",
  tutoContinue: "Continuer",
  tutoStep: (n: number, total: number) => `Tuto ${n} / ${total}`,
  restart: "Recommencer",
  nextLevel: "Niveau suivant",
  hint: "Solution",
  hintPlaying: "Regarde bien : voici une solution…",
  solutionLabel: "Solution",
  prevSolution: "Solution précédente",
  nextSolution: "Solution suivante",

  stuck: "Bloqué",
  stuckBody: (left: number) => `Plus aucun dash possible. Il restait ${plural(left, "case", "cases")}.`,
  clear: "Réussi",
  perfect: "Perfect",
  solved: "Solution",
  clearBody: (cells: number, dashes: number, min: number) =>
    `${plural(cells, "case", "cases")} en ${plural(dashes, "dash", "dashs")}${dashes <= min ? " : le minimum !" : ` (minimum ${min})`}`,
  solutionsLabel: "Solutions",
  /** Explique le compteur « 3 / 12 » de l'écran de fin. */
  solutionsExplained: (found: number, total: number, complete: boolean) =>
    total === 1 && complete
      ? "Il n'y a qu'une façon de remplir cette grille."
      : `Tu as trouvé ${found} ${found < 2 ? "façon" : "façons"} de remplir cette grille, sur ${complete ? "" : "plus de "}${total}.`,
  newFind: "Nouvelle !",
  alreadyFound: "Déjà trouvée",
  seenWithHint: "Solution déjà vue",

  dashes: (n: number) => plural(n, "dash", "dashs"),
  fraction,
  ofSolutions: (found: number, total: number, complete: boolean) =>
    total === 1 && complete ? "solution unique" : `${fraction(found, total, complete)} solutions`,
  replay: "Revoir le niveau",
  missAbandon: (left: number) => `Pas fini · reste ${plural(left, "case", "cases")}`,
  missHint: "Solution vue",
  empty: (d: Difficulty) => `Aucun niveau ${frDifficulties[d]} joué pour l'instant. Termine un niveau pour le voir ici.`,
};

export type Texts = typeof fr;

const enDifficulties: Record<Difficulty, string> = { facile: "Easy", normal: "Normal", difficile: "Hard" };
const enDirs: Record<Dir, string> = { haut: "up", bas: "down", gauche: "left", droite: "right" };

const en: Texts = {
  locale: "en",
  game: "ZIGZAP",
  tagline: "Dash to the wall. Fill the whole grid.",
  difficulty: "Difficulty",
  difficulties: enDifficulties,
  difficultyDetail: {
    facile: "5 × 5 · about 20 cells",
    normal: "7 × 7 · about 38 cells",
    difficile: "9 × 9 · about 56 cells",
  },

  keys: { space: "Space", enter: "Enter", escape: "Esc" },

  play: "Play",
  history: "History",
  menu: "Menu",
  review: "Review",
  level: (seed) => `Level ${levelNumber(seed)}`,
  board: (cols, rows) => `${cols} × ${rows} grid`,

  placement: "Pick your starting cell with the arrows or the mouse.",
  placementTouch: "Tap a cell to start there.",
  moveCursor: "Choose",
  placeStart: "Start here",
  playing: "Pick a direction: you dash to the wall.",
  playingTouch: "Swipe the grid or tap an arrow: you dash to the wall.",
  changeStart: "Click another cell to move your start.",
  changeStartTouch: "Tap another cell to move your start.",
  dashTo: (d) => `Dash ${enDirs[d]}`,
  undoTo: (d) => `Undo the last dash (${enDirs[d]})`,
  undoHint: (arrow) => `Press ${arrow} to undo your last dash.`,
  undoHintTouch: (d) => `Swipe ${enDirs[d]} to undo your last dash.`,
  tutoSwipe: (d) => `Swipe ${enDirs[d]}.`,
  tutoKey: (arrow) => `Press the ${arrow} key`,
  tutoFind: "Find the path!",
  tutoStart: "START →",
  tutoGoal: "FINISH ↓",
  tutoHelp: "Need a hand?",
  tutoHint: "Hint",
  tutoPlay: "Your turn!",
  tutoRulePlace: "Tap a cell to place your start.",
  tutoRulePlaceKeys: (enter) => `Click a cell to place your start (or arrows, then ${enter}).`,
  tutoRuleDash: "Swipe: you dash straight ahead until an edge, a bush or a cell you already crossed.",
  tutoRuleDashKeys: "Press an arrow: you dash straight ahead until an edge, a bush or a cell you already crossed.",
  tutoRuleFill: "Fill every cell to win.",
  tutoEnd: "You know the rules. Time for the real levels!",
  tutoContinue: "Continue",
  tutoStep: (n, total) => `Tutorial ${n} / ${total}`,
  restart: "Restart",
  nextLevel: "Next level",
  hint: "Solution",
  hintPlaying: "Watch closely: here is a solution…",
  solutionLabel: "Solution",
  prevSolution: "Previous solution",
  nextSolution: "Next solution",

  stuck: "Stuck",
  stuckBody: (left) => `No dash left. ${plural(left, "cell", "cells")} to go.`,
  clear: "Clear",
  perfect: "Perfect",
  solved: "Solution",
  clearBody: (cells, dashes, min) =>
    `${plural(cells, "cell", "cells")} in ${plural(dashes, "dash", "dashes")}${dashes <= min ? ": the minimum!" : ` (minimum ${min})`}`,
  solutionsLabel: "Solutions",
  solutionsExplained: (found, total, complete) =>
    total === 1 && complete
      ? "There is only one way to fill this grid."
      : `You found ${found} of ${complete ? "" : "more than "}${total} ways to fill this grid.`,
  newFind: "New!",
  alreadyFound: "Already found",
  seenWithHint: "Solution already seen",

  dashes: (n) => plural(n, "dash", "dashes"),
  fraction,
  ofSolutions: (found, total, complete) => (total === 1 && complete ? "only solution" : `${fraction(found, total, complete)} solutions`),
  replay: "Review the level",
  missAbandon: (left) => `Not finished · ${plural(left, "cell", "cells")} left`,
  missHint: "Solution seen",
  empty: (d) => `No ${enDifficulties[d]} level played yet. Finish a level to see it here.`,
};

const esDifficulties: Record<Difficulty, string> = { facile: "Fácil", normal: "Normal", difficile: "Difícil" };
const esDirs: Record<Dir, string> = { haut: "arriba", bas: "abajo", gauche: "la izquierda", droite: "la derecha" };

const es: Texts = {
  locale: "es",
  game: "ZIGZAP",
  tagline: "Haz un dash hasta el muro. Llena toda la cuadrícula.",
  difficulty: "Dificultad",
  difficulties: esDifficulties,
  difficultyDetail: {
    facile: "5 × 5 · unas 20 casillas",
    normal: "7 × 7 · unas 38 casillas",
    difficile: "9 × 9 · unas 56 casillas",
  },

  keys: { space: "Espacio", enter: "Intro", escape: "Esc" },

  play: "Jugar",
  history: "Historial",
  menu: "Menú",
  review: "Repasar",
  level: (seed) => `Nivel ${levelNumber(seed)}`,
  board: (cols, rows) => `Cuadrícula de ${cols} × ${rows}`,

  placement: "Elige tu casilla de salida con las flechas o el ratón.",
  placementTouch: "Toca una casilla para empezar ahí.",
  moveCursor: "Elegir",
  placeStart: "Empezar aquí",
  playing: "Elige una dirección: haces un dash hasta el muro.",
  playingTouch: "Desliza sobre la cuadrícula o toca una flecha: haces un dash hasta el muro.",
  changeStart: "Haz clic en otra casilla para mover tu salida.",
  changeStartTouch: "Toca otra casilla para mover tu salida.",
  dashTo: (d) => `Dash hacia ${esDirs[d]}`,
  undoTo: (d) => `Deshacer el último dash (hacia ${esDirs[d]})`,
  undoHint: (arrow) => `Pulsa ${arrow} para deshacer tu último dash.`,
  undoHintTouch: (d) => `Desliza hacia ${esDirs[d]} para deshacer tu último dash.`,
  tutoSwipe: (d) => `Desliza hacia ${esDirs[d]}.`,
  tutoKey: (arrow) => `Pulsa la flecha ${arrow}`,
  tutoFind: "¡Encuentra el camino!",
  tutoStart: "SALIDA →",
  tutoGoal: "LLEGADA ↓",
  tutoHelp: "¿Te ayudo?",
  tutoHint: "Pista",
  tutoPlay: "¡Te toca jugar!",
  tutoRulePlace: "Toca una casilla para poner tu salida.",
  tutoRulePlaceKeys: (enter) => `Haz clic en una casilla para poner tu salida (o flechas y luego ${enter}).`,
  tutoRuleDash: "Desliza el dedo: haces un dash en línea recta hasta un borde, un arbusto o una casilla ya recorrida.",
  tutoRuleDashKeys: "Pulsa una flecha: haces un dash en línea recta hasta un borde, un arbusto o una casilla ya recorrida.",
  tutoRuleFill: "Llena todas las casillas para ganar.",
  tutoEnd: "Ya conoces las reglas. ¡Vamos con los niveles de verdad!",
  tutoContinue: "Continuar",
  tutoStep: (n, total) => `Tutorial ${n} / ${total}`,
  restart: "Reiniciar",
  nextLevel: "Siguiente nivel",
  hint: "Solución",
  hintPlaying: "Fíjate bien: aquí tienes una solución…",
  solutionLabel: "Solución",
  prevSolution: "Solución anterior",
  nextSolution: "Solución siguiente",

  stuck: "Sin salida",
  stuckBody: (left) => `Ya no puedes hacer ningún dash. ${left === 1 ? "Quedaba" : "Quedaban"} ${plural(left, "casilla", "casillas")}.`,
  clear: "Superado",
  perfect: "Perfect",
  solved: "Solución",
  clearBody: (cells, dashes, min) =>
    `${plural(cells, "casilla", "casillas")} en ${plural(dashes, "dash", "dashes")}${dashes <= min ? ": ¡el mínimo!" : ` (mínimo ${min})`}`,
  solutionsLabel: "Soluciones",
  solutionsExplained: (found, total, complete) =>
    total === 1 && complete
      ? "Solo hay una forma de llenar esta cuadrícula."
      : `Has encontrado ${found} de ${complete ? "" : "más de "}${total} formas de llenar esta cuadrícula.`,
  newFind: "¡Nueva!",
  alreadyFound: "Ya encontrada",
  seenWithHint: "Solución ya vista",

  dashes: (n) => plural(n, "dash", "dashes"),
  fraction,
  ofSolutions: (found, total, complete) => (total === 1 && complete ? "solución única" : `${fraction(found, total, complete)} soluciones`),
  replay: "Repasar el nivel",
  missAbandon: (left) => `Sin terminar · ${left === 1 ? "queda" : "quedan"} ${plural(left, "casilla", "casillas")}`,
  missHint: "Solución vista",
  empty: (d) => `Todavía no has jugado ningún nivel ${esDifficulties[d]}. Termina un nivel para verlo aquí.`,
};

export const TEXTS: Record<Lang, Texts> = { fr, en, es };

/** Langue du jeu, choisie une fois au lancement d'après le téléphone. */
export const LANG: Lang = phoneLang();

/** Textes affichés. */
export const T: Texts = TEXTS[LANG];
