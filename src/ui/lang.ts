import type { Lang } from "./texts";

/**
 * Langue du jeu d'après une étiquette de langue du navigateur (« fr-CA », « es-419 ») :
 * français, anglais ou espagnol, et l'anglais pour toute autre langue.
 */
export function langFrom(tag: string | undefined): Lang {
  const base = tag?.toLowerCase().split(/[-_]/)[0];
  return base === "fr" || base === "es" ? base : "en";
}

/** Langue du téléphone : la première des langues préférées du joueur. */
export const phoneLang = (): Lang => langFrom(navigator.languages?.[0] ?? navigator.language);
