import { allMisses, allWins, lastDifficulty } from "./palmares";
import { read, write } from "./storage";

const KEY = "snake-like/tuto/v1";

export type TutoStep = 1 | 2 | 3;
export const STEPS: readonly TutoStep[] = [1, 2, 3];
const LAST: TutoStep = 3;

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
  return STEPS.find((n) => n > done) ?? null;
}

/** Raccourci pour rejouer un tuto à volonté : `?tuto=1`, `?tuto=2` ou `?tuto=3` à la fin de l'adresse. */
export function tutoFromUrl(search = window.location.search): TutoStep | null {
  const v = new URLSearchParams(search).get("tuto");
  return STEPS.find((n) => String(n) === v) ?? null;
}
