import { useEffect, useState } from "react";
import type { Cell } from "../../core/types";
import { cssMs } from "./useReducedMotion";

/** L'annulation est la même glissade, à l'envers et un peu plus vite. */
const UNDO_SPEED = 0.7;

/**
 * Partie du chemin à afficher. Quand le chemin s'allonge, on avance d'une case
 * toutes les `step-duration` pour montrer la glissade ; quand un dash est annulé
 * (`undos` augmente), on recule de la même façon, un peu plus vite. Tout autre
 * raccourcissement (Recommencer, Indice) est immédiat.
 */
export function useSlide(path: Cell[], undos: number, reduced: boolean) {
  const [visible, setVisible] = useState(path.length);
  const [last, setLast] = useState({ path, undos });
  // Chemin d'avant l'annulation, gardé le temps du retour en arrière.
  const [undone, setUndone] = useState<Cell[] | null>(null);
  // Pendant le rendu, pas dans un effet : sinon le dash annulé disparaîtrait d'un coup le temps d'une image.
  if (path !== last.path) {
    setLast({ path, undos });
    setUndone(undos > last.undos && !reduced ? last.path : null);
  }

  const length = path.length;
  useEffect(() => {
    if (undone) {
      if (visible <= length) return setUndone(null);
      const t = setTimeout(() => setVisible((v) => v - 1), cssMs("--step-duration", 55) * UNDO_SPEED);
      return () => clearTimeout(t);
    }
    // Placement du départ (0 → 1) ou nouvelle partie : immédiat.
    if (reduced || length <= visible || visible === 0) {
      setVisible(length);
      return;
    }
    const t = setTimeout(() => setVisible((v) => Math.min(v + 1, length)), cssMs("--step-duration", 55));
    return () => clearTimeout(t);
  }, [length, visible, reduced, undone]);

  const shown = (undone ?? path).slice(0, visible);
  return { shown, visible: shown.length, sliding: undone !== null || visible < length };
}
