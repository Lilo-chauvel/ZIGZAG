import { useEffect, useReducer, useRef, useState } from "react";
import { dirBetween, dirsOf, reduce } from "../../core/game";
import { newTuto1, tuto1Cue } from "../../core/tuto";
import type { Dir } from "../../core/types";
import { markTutoDone } from "../../store/tuto";
import { ARROWS } from "../components/controls";
import { SwipeCue } from "../components/SwipeCue";
import { TileBoard } from "../components/TileBoard";
import { ringOrigin, WinRing } from "../components/WinRing";
import { useKeyboard } from "../hooks/useKeyboard";
import { cssMs, useReducedMotion } from "../hooks/useReducedMotion";
import { useSlide } from "../hooks/useSlide";
import { useSwipe } from "../hooks/useSwipe";
import { useTouch } from "../hooks/useTouch";
import { useWinSequence } from "../hooks/useWinSequence";
import { T } from "../texts";
import s from "./Tuto.module.css";

/** Le geste est montré dès l'ouverture, puis un court instant après chaque dash. */
const CUE_DELAY = 250;
/** Sans action du joueur, la consigne s'écrit (3 à 5 s dans LILO-40). */
const HELP_DELAY = 4000;
/** Mouvement réduit : le temps de voir la grille remplie avant de partir. */
const REDUCED_PAUSE = 500;

/** Tuto 1 : apprendre le dash, sans texte. Le départ est posé, un geste animé montre le prochain dash. */
export function Tuto1({ onDone }: { onDone: () => void }) {
  const [state, dispatch] = useReducer(reduce, undefined, newTuto1);
  const reduced = useReducedMotion();
  const touch = useTouch();
  const { shown, ahead, sliding, stepMs } = useSlide(state.path, state.rewinds, reduced, cssMs("--board-run", 525) / state.grid.length);
  const won = state.phase === "gagné";
  const win = useWinSequence(won && !sliding, state.path.length, reduced);
  const svgRef = useRef<SVGSVGElement>(null);

  // Une direction donnée pendant une glissade est jouée dès qu'elle se termine.
  const queued = useRef<Dir | null>(null);
  const move = (dir: Dir) => {
    if (sliding) queued.current = dir;
    else dispatch({ type: "glisser", dir, now: Date.now() });
  };
  useEffect(() => {
    if (sliding || !queued.current) return;
    const dir = queued.current;
    queued.current = null;
    dispatch({ type: "glisser", dir, now: Date.now() });
  }, [sliding]);
  // Touche maintenue : elle ne doit pas annuler puis rejouer des dashs en rafale.
  useKeyboard({ dir: (d, repeat) => !repeat && move(d) });
  const { swiped: _, ...swipe } = useSwipe(move);

  // Aide : d'abord le geste, puis la consigne. Tout repart de zéro à chaque dash.
  const [help, setHelp] = useState<"rien" | "geste" | "consigne">("geste");
  const opened = useRef(true);
  useEffect(() => {
    if (sliding || won) {
      opened.current = false;
      return setHelp("rien");
    }
    const timers = [setTimeout(() => setHelp("consigne"), HELP_DELAY)];
    if (!opened.current) timers.push(setTimeout(() => setHelp("geste"), CUE_DELAY));
    return () => timers.forEach(clearTimeout);
  }, [sliding, won, state.path]);
  const cue = help === "rien" || sliding ? null : tuto1Cue(state);

  // Tuto réussi : on le note tout de suite, et on enchaîne sans bouton après l'animation.
  useEffect(() => {
    if (won) markTutoDone();
  }, [won]);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (win.stage !== "fin") return;
    const t = setTimeout(() => done.current(), reduced ? REDUCED_PAUSE : 0);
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

  const from = shown[shown.length - 1], to = ahead[ahead.length - 1];
  const running = sliding && from !== to;
  const celebrating = win.stage === "anneau" || win.stage === "fin";
  const ring = win.stage === "anneau" && svgRef.current ? ringOrigin(state.grid, state.path, svgRef.current.getBoundingClientRect()) : null;

  return (
    <main className={s.screen} {...swipe}>
      <div className={s.board}>
        <TileBoard
          ref={svgRef}
          grid={state.grid}
          path={ahead}
          greenUpTo={win.greenUpTo}
          phase={celebrating ? "gagné" : "jeu"}
          facing={running ? dirBetween(from, to) : (dirsOf(state).at(-1) ?? null)}
          running={running}
          stepMs={stepMs}
        />
      </div>
      {ring && <WinRing {...ring} />}
      <div className={s.cue}>
        <SwipeCue dir={cue} />
      </div>
      <p className={s.help} aria-live="polite">
        {cue && help === "consigne" && (touch ? T.tutoSwipe(cue) : T.tutoKey(ARROWS[cue]))}
      </p>
    </main>
  );
}
