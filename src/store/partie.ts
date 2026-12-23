import { DIFFICULTY_ORDER } from "../core/grid";
import type { Difficulty } from "../core/types";
import { read, remove, write } from "./storage";
import { STEPS, type TutoStep } from "./tuto";

// La partie en cours, gardée à chaque geste : un téléphone peut fermer l'app sans prévenir.
// Une seule à la fois. L'écran sait où l'on est, `state` (voir `core/save.ts`) ce qui y est joué.

const KEY = "snake-like/partie/v1";

export type Place =
  | { name: "tuto"; step: TutoStep }
  | { name: "jeu" | "revoir"; difficulty: Difficulty; seed: number };

export type Current = Place & { state: unknown };

export const saveCurrent = (place: Place, state: unknown) => write(KEY, { ...place, state });

/** Plus de partie en cours : le joueur est revenu au menu. */
export const clearCurrent = () => remove(KEY);

/** Partie à reprendre au lancement, ou null. `state` est vérifié par `core/save.ts` au moment de reprendre. */
export function currentGame(): Current | null {
  const v = read<Partial<Record<"name" | "step" | "difficulty" | "seed" | "state", unknown>> | null>(KEY, null);
  if (typeof v !== "object" || v === null) return null;
  const { name, state } = v;
  if (name === "tuto") {
    const step = STEPS.find((n) => n === v.step);
    return step ? { name, step, state } : null;
  }
  if (name !== "jeu" && name !== "revoir") return null;
  const difficulty = DIFFICULTY_ORDER.find((d) => d === v.difficulty), seed = v.seed;
  return difficulty && typeof seed === "number" && Number.isInteger(seed) && seed > 0 ? { name, difficulty, seed, state } : null;
}
