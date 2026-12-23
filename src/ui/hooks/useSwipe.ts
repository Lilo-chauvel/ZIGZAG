import { useRef, type PointerEvent } from "react";
import type { Dir } from "../../core/types";

/** Distance minimale (px) pour qu'un geste soit un dash et pas un tap. */
const MIN_SWIPE = 24;

/**
 * Glisser du doigt (ou de la souris) dans une direction. À étaler sur l'élément écouté.
 * `swiped` évite qu'un glissement commencé et fini sur la même case compte aussi comme un tap.
 */
export function useSwipe(onSwipe: (d: Dir) => void) {
  const from = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onPointerDown = (e: PointerEvent) => {
    from.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };
  const onPointerUp = (e: PointerEvent) => {
    const start = from.current;
    from.current = null;
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < MIN_SWIPE) return;
    swiped.current = true;
    onSwipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "droite" : "gauche") : dy > 0 ? "bas" : "haut");
  };
  return { swiped, onPointerDown, onPointerUp };
}
