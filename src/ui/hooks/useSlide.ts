import { useEffect, useState } from "react";
import type { Cell, Grid } from "../../core/types";
import { cssMs } from "./useReducedMotion";

/** Durée d'une case (ms) : traverser la grille prend `--board-run`, quelle que soit sa taille. */
export const stepOf = (grid: Grid) => cssMs("--board-run", 525) / grid.length;

/** L'annulation est la même glissade, à l'envers et un peu plus vite. */
const UNDO_SPEED = 0.7;

/**
 * Partie du chemin à afficher. Quand le chemin s'allonge, on avance d'une case
 * toutes les `step` ms pour montrer la glissade ; quand un dash est annulé
 * (`undos` augmente), on recule de la même façon, un peu plus vite. Tout autre
 * raccourcissement (Recommencer, Indice) est immédiat.
 *
 * `step` : durée d'une case, voir `stepOf()`.
 * `ahead` : le chemin jusqu'à la case vers laquelle on avance (ou recule) pendant cette étape,
 * pour un personnage qui court d'une case à l'autre ; égal à `shown` à l'arrêt. `stepMs` : durée de cette étape.
 */
export function useSlide(path: Cell[], undos: number, reduced: boolean, step: number) {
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
  const stepMs = step * (undone ? UNDO_SPEED : 1);
  useEffect(() => {
    if (undone) {
      if (visible <= length) return setUndone(null);
      const t = setTimeout(() => setVisible((v) => v - 1), stepMs);
      return () => clearTimeout(t);
    }
    // Placement du départ (0 → 1) ou nouvelle partie : immédiat.
    if (reduced || length <= visible || visible === 0) {
      setVisible(length);
      return;
    }
    const t = setTimeout(() => setVisible((v) => Math.min(v + 1, length)), stepMs);
    return () => clearTimeout(t);
  }, [length, visible, reduced, undone, stepMs]);

  const shown = (undone ?? path).slice(0, visible);
  const next = undone ? Math.max(visible - 1, length) : visible + 1;
  return { shown, visible: shown.length, sliding: undone !== null || visible < length, ahead: (undone ?? path).slice(0, next), stepMs };
}
