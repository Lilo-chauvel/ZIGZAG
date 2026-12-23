import { useEffect, useRef } from "react";
import type { GameState } from "../../core/game";
import type { Dir } from "../../core/types";
import { markTutoDone, type TutoStep } from "../../store/tuto";
import { useKeyboard, type KeyHandlers } from "./useKeyboard";
import { cssMs, useReducedMotion } from "./useReducedMotion";
import { useSlide } from "./useSlide";
import { useSwipe } from "./useSwipe";
import { useTouch } from "./useTouch";
import { useWinSequence } from "./useWinSequence";

/** Mouvement réduit : le temps de voir la grille remplie avant de partir. */
const REDUCED_PAUSE = 500;

interface Options {
  step: TutoStep;
  game: GameState;
  play: (dir: Dir) => void;
  /** Tuto réussi, animation finie : on enchaîne sans bouton. Absent : l'écran affiche sa propre fin. */
  onDone?: () => void;
  keys?: Omit<KeyHandlers, "dir">;
}

/** Ce que tous les tutos partagent : course, gestes et clavier, victoire, enchaînement. S'affiche avec `TutoScreen`. */
export function useTuto({ step, game, play, onDone, keys }: Options) {
  const reduced = useReducedMotion();
  const touch = useTouch();
  const slide = useSlide(game.path, game.rewinds, reduced, cssMs("--board-run", 525) / game.grid.length);
  const { sliding } = slide;
  const won = game.phase === "gagné";
  const win = useWinSequence(won && !sliding, game.path.length, reduced);

  // Une direction donnée pendant une glissade est jouée dès qu'elle se termine.
  const queued = useRef<Dir | null>(null);
  const move = (dir: Dir) => {
    if (sliding) queued.current = dir;
    else play(dir);
  };
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => {
    if (sliding || !queued.current) return;
    const dir = queued.current;
    queued.current = null;
    playRef.current(dir);
  }, [sliding]);
  // Touche maintenue : elle ne doit pas annuler puis rejouer des dashs en rafale.
  useKeyboard({ ...keys, dir: (d, repeat) => !repeat && move(d) });
  const { swiped, ...swipe } = useSwipe(move);

  // Tuto réussi : on le note tout de suite, et on enchaîne après l'animation.
  useEffect(() => {
    if (won) markTutoDone(step);
  }, [won, step]);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (win.stage !== "fin") return;
    const t = setTimeout(() => done.current?.(), reduced ? REDUCED_PAUSE : 0);
    return () => clearTimeout(t);
  }, [win.stage, reduced]);

  // La barre du navigateur prend la couleur de l'écran clair.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const before = meta.content;
    meta.content = getComputedStyle(document.documentElement).getPropertyValue("--cream-0").trim() || before;
    return () => void (meta.content = before);
  }, []);

  /** Oublie le dash en attente (Recommencer, Indice). */
  const clearQueue = () => void (queued.current = null);
  return { step, game, touch, reduced, slide, sliding, won, win, swipe, swiped, clearQueue };
}

export type TutoRun = ReturnType<typeof useTuto>;
