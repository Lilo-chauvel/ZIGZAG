import { allMisses, allWins, lastDifficulty } from "./palmares";
import { read, write } from "./storage";

const KEY = "snake-like/tuto/v1";

export const markTutoDone = () => write(KEY, true);

/** Premier lancement : tuto jamais terminé, et aucune trace d'une partie d'avant l'existence des tutos. */
export const isFirstLaunch = () =>
  !read(KEY, false) && lastDifficulty() === null && allWins().length === 0 && allMisses().length === 0;
