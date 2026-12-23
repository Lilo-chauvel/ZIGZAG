import { allMisses, allWins, lastDifficulty } from "./palmares";
import { read, write } from "./storage";

const KEY = "snake-like/tuto/v1";

export type TutoStep = 1 | 2;
const LAST: TutoStep = 2;

/** Dernier tuto réussi. `true` vient de l'époque où il n'y avait que le tuto 1 : ce joueur a déjà vu le menu. */
const lastDone = () => {
  const v = read<number | true>(KEY, 0);
  return v === true ? LAST : v;
};

/** Rejouer un tuto déjà passé ne fait jamais reculer. */
export const markTutoDone = (step: TutoStep) => {
  if (step > lastDone()) write(KEY, step);
};

/** Tuto à ouvrir au lancement, ou null : tutos finis, ou traces d'une partie d'avant l'existence des tutos. */
export function nextTuto(): TutoStep | null {
  if (lastDifficulty() !== null || allWins().length > 0 || allMisses().length > 0) return null;
  const done = lastDone();
  return done >= LAST ? null : done === 1 ? 2 : 1;
}

/** Raccourci pour rejouer un tuto à volonté : `?tuto=1` ou `?tuto=2` à la fin de l'adresse. */
export function tutoFromUrl(search = window.location.search): TutoStep | null {
  const v = new URLSearchParams(search).get("tuto");
  return v === "1" ? 1 : v === "2" ? 2 : null;
}
