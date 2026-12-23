import { useEffect, useRef } from "react";
import type { LevelState } from "../../core/level";

/** Indice : joue le dash suivant (`next`) une fois la glissade précédente affichée, après `pause` ms. */
export function useHintPlayback({ solving, game: { phase } }: LevelState, sliding: boolean, pause: number, next: () => void) {
  const ref = useRef(next);
  ref.current = next;
  useEffect(() => {
    if (!solving || sliding) return;
    if (phase !== "jeu" || solving.length === 0) return ref.current();
    const t = setTimeout(() => ref.current(), pause);
    return () => clearTimeout(t);
  }, [solving, sliding, phase, pause]);
}
