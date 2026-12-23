import { useEffect, useReducer, useRef, useState } from "react";
import { centerCell, moveCursor } from "../../core/cursor";
import { availableDirs, canPlace, dirsOf, undoDir } from "../../core/game";
import { DIFFICULTIES } from "../../core/grid";
import { canHint, isPerfect, missOnLeave, newLevel, reduceLevel } from "../../core/level";
import type { Cell, Difficulty, Dir } from "../../core/types";
import { addMiss, foundSolutions, saveOutcome } from "../../store/palmares";
import { Board } from "../components/Board";
import { ARROWS, ArrowPad, Button, Counter, Hint, Hud } from "../components/controls";
import { ringOrigin, WinRing } from "../components/WinRing";
import { useKeyboard } from "../hooks/useKeyboard";
import { cssMs, useReducedMotion } from "../hooks/useReducedMotion";
import { useSlide } from "../hooks/useSlide";
import { useSwipe } from "../hooks/useSwipe";
import { useTouch } from "../hooks/useTouch";
import { useWinSequence } from "../hooks/useWinSequence";
import { T } from "../texts";
import s from "./screens.module.css";

interface Props {
  difficulty: Difficulty;
  seed: number;
  /** Quitter : vers le menu, ou vers l'historique en mode revoir. */
  onMenu: () => void;
  /** Absent = mode revoir (niveau rouvert depuis l'historique) : pas de « Niveau suivant », rien d'ajouté à l'historique. */
  onNewGrid?: () => void;
}

export function Game({ difficulty, seed, onMenu, onNewGrid }: Props) {
  const review = !onNewGrid;
  const [level, dispatch] = useReducer(reduceLevel, undefined, () => newLevel(difficulty, seed, { review, found: foundSolutions(difficulty, seed) }));
  const { game: state, all, solving, assisted, solIndex, findStatus } = level;
  // Curseur de placement (clavier et souris) : la case où le départ sera posé.
  const [cursor, setCursor] = useState<Cell>(() => centerCell(state.grid));
  const reduced = useReducedMotion();
  const touch = useTouch();
  const { shown: shownPath, visible, sliding } = useSlide(state.path, state.rewinds, reduced);
  const won = state.phase === "gagné";
  const win = useWinSequence(won && !sliding, state.path.length, reduced);
  const svgRef = useRef<SVGSVGElement>(null);
  const dirs = dirsOf(state);
  const conf = DIFFICULTIES[difficulty];
  const found = level.found.length;
  const foundLabel = T.fraction(found, all.solutions.length, all.complete);
  const canSolve = canHint(level);

  // Tant que la glissade s'affiche, on montre l'état « en jeu ».
  const shownPhase = sliding && state.phase !== "placement" ? "jeu" : state.phase;
  const boardPhase = won && (win.stage === "anneau" || win.stage === "fin") ? "gagné" : shownPhase === "gagné" ? "jeu" : shownPhase;
  const ended = win.stage === "fin";

  // Le moteur dit quoi enregistrer (un nouvel objet à chaque partie finie).
  useEffect(() => {
    if (level.outcome) saveOutcome(difficulty, seed, level.outcome);
  }, [level.outcome, difficulty, seed]);

  const leave = (then: () => void) => {
    const miss = missOnLeave(level, Date.now());
    if (miss) addMiss(miss);
    then();
  };
  // Une touche pressée pendant une glissade est jouée dès qu'elle se termine.
  const queued = useRef<Dir | null>(null);
  const move = (dir: Dir, repeat = false) => {
    if (solving) return;
    // Touche maintenue : elle déplace le curseur, mais ne doit pas annuler puis rejouer des dashs en rafale.
    if (repeat && state.phase !== "placement") return;
    if (assisted && ended && (dir === "gauche" || dir === "droite")) return solveIt(dir === "gauche" ? -1 : 1);
    if (state.phase === "placement") return setCursor((c) => moveCursor(state.grid, c, dir));
    // Bloqué, il reste un geste : l'inverse du dernier dash, qui l'annule.
    if (state.phase !== "jeu" && state.phase !== "bloqué") return;
    if (sliding) queued.current = dir;
    else dispatch({ type: "glisser", dir, now: Date.now() });
  };
  useEffect(() => {
    if (sliding || !queued.current) return;
    const dir = queued.current;
    queued.current = null;
    dispatch({ type: "glisser", dir, now: Date.now() });
  }, [sliding]);
  const back = undoDir(state);
  const restart = () => {
    // Pas pendant l'animation de victoire.
    if (won && !ended) return;
    dispatch({ type: "recommencer" });
  };
  const solveIt = (delta?: number) => {
    if (!canSolve || (won && !ended)) return;
    queued.current = null;
    dispatch({ type: "indice", delta, now: Date.now() });
  };
  // Indice : joue le dash suivant une fois la glissade précédente affichée.
  useEffect(() => {
    if (!solving || sliding) return;
    const next = () => dispatch({ type: "dashIndice", now: Date.now() });
    if (state.phase !== "jeu" || solving.length === 0) return next();
    const t = setTimeout(next, reduced ? 0 : cssMs("--step-duration", 55) * 3);
    return () => clearTimeout(t);
  }, [solving, sliding, state.phase, reduced]);
  const place = (cell: Cell) => {
    if (solving) return;
    setCursor(cell);
    dispatch({ type: "placer", cell, now: Date.now() });
  };
  // Départ posé mais aucun dash joué : on peut encore le déplacer en touchant une autre case.
  const canMoveStart = canPlace(state) && !solving && !sliding;
  // Toucher la grille : déplacer le départ tant qu'aucun dash n'est joué, sinon toucher le départ = Recommencer.
  const touchCell = (cell: Cell) => {
    if (swiped.current) return;
    if (canMoveStart) return place(cell);
    if (solving || sliding || state.moveEnds.length === 0) return;
    const [r, c] = state.path[0];
    if (cell[0] === r && cell[1] === c) restart();
  };

  // Après une partie : niveau suivant, ou en mode revoir un nouvel essai sur le même niveau.
  const next = () => (onNewGrid ? leave(onNewGrid) : restart());

  useKeyboard({
    dir: move,
    restart,
    space: () => (state.phase === "placement" ? place(cursor) : (ended || state.phase === "bloqué") && next()),
    enter: () => (state.phase === "placement" ? place(cursor) : ended && next()),
    escape: () => leave(onMenu),
    h: () => solveIt(),
  });

  // Glisser du doigt sur le plateau (mobile).
  const { swiped, ...swipe } = useSwipe(move);

  const ring = win.stage === "anneau" && svgRef.current ? ringOrigin(state.grid, state.path, svgRef.current.getBoundingClientRect()) : null;

  const left = state.cells - state.path.length;
  const tone = state.phase === "placement" ? "muted" : shownPhase === "bloqué" ? "danger" : ended ? "success" : "ink";

  return (
    <main className={s.screen}>
      <div className={s.topBar}>
        <Hint k={T.keys.escape} onClick={() => leave(onMenu)}>
          {review ? T.history : T.menu}
        </Hint>
        <span className={s.seed}>{T.level(seed)}</span>
      </div>
      {review ? (
        <div className={s.hudRow}>
          <Counter label={T.solutionsLabel} value={foundLabel} tone="success" />
          <Counter label={`${T.review} · ${T.difficulties[difficulty]} · ${conf.size} × ${conf.size}`} value={`${visible} / ${state.cells}`} tone={tone} align="end" />
        </div>
      ) : (
        <Hud caption={`${T.difficulties[difficulty]} · ${conf.size} × ${conf.size}`} value={`${visible} / ${state.cells}`} tone={tone} />
      )}

      <div className={s.boardWrap} {...swipe}>
        <Board
          ref={svgRef}
          grid={state.grid}
          path={shownPath}
          greenUpTo={win.greenUpTo}
          phase={boardPhase}
          ghost={state.phase === "placement" ? cursor : null}
          hideStartRing={win.stage === "anneau" || ended}
          onCellHover={state.phase === "placement" ? (c) => c && setCursor(c) : undefined}
          onCellClick={won ? undefined : touchCell}
        />
      </div>
      {ring && <WinRing {...ring} />}

      <section className={s.foot} aria-live="polite">
        {state.phase === "placement" && (
          <>
            <p className={s.body}>{touch ? T.placementTouch : T.placement}</p>
            <div className={s.hints}>
              <Hint k="↑↓←→">{T.moveCursor}</Hint>
              <Hint k={T.keys.space}>{T.placeStart}</Hint>
              {canSolve && (
                <Hint k="H" onClick={() => solveIt()}>
                  {T.hint}
                </Hint>
              )}
            </div>
          </>
        )}

        {shownPhase === "jeu" && (
          <>
            <p className={s.body}>{solving ? T.hintPlaying : touch ? T.playingTouch : T.playing}</p>
            {canMoveStart && state.phase === "jeu" && <p className={s.body}>{touch ? T.changeStartTouch : T.changeStart}</p>}
            <div className={s.controls}>
              <ArrowPad available={sliding || solving ? [] : availableDirs(state)} last={dirs.at(-1) ?? null} undo={sliding || solving ? null : back} onDir={solving ? undefined : move} />
              {!solving && (
                <div className={s.stack}>
                  <Hint k="R" onClick={restart}>
                    {T.restart}
                  </Hint>
                  {canSolve && (
                    <Hint k="H" onClick={() => solveIt()}>
                      {T.hint}
                    </Hint>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {shownPhase === "bloqué" && (
          <>
            <h2 className={s.headline}>{T.stuck}</h2>
            <p className={s.body}>
              {T.stuckBody(left)} <span>{back ? (touch ? T.undoHintTouch(back) : T.undoHint(ARROWS[back])) : touch ? T.changeStartTouch : T.changeStart}</span>
            </p>
            <div className={s.actions}>
              <Button shortcut="R" onClick={restart} autoFocus>
                {T.restart}
              </Button>
              {canSolve && (
                <Button variant="secondary" shortcut="H" onClick={() => solveIt()}>
                  {T.hint}
                </Button>
              )}
              {!review && (
                <Button variant="secondary" shortcut={T.keys.space} onClick={next}>
                  {T.nextLevel}
                </Button>
              )}
            </div>
          </>
        )}

        {ended && state.startedAt != null && state.endedAt != null && (
          <>
            <h2 className={s.headline}>{assisted ? T.solved : isPerfect(level) ? T.perfect : T.clear}</h2>
            <p className={s.body}>{T.clearBody(state.cells, state.moveEnds.length, all.minMoves)}</p>
            {!assisted && (
              <div className={s.found}>
                <Counter label={T.solutionsLabel} value={foundLabel} tone="success" />
                <p className={s.foundText}>{T.solutionsExplained(found, all.solutions.length, all.complete)}</p>
                {review && findStatus && (
                  <span className={[s.newFind, findStatus === "new" ? "" : s.alreadyFound].join(" ")}>
                    {findStatus === "new" ? T.newFind : findStatus === "already" ? T.alreadyFound : T.seenWithHint}
                  </span>
                )}
              </div>
            )}
            {assisted && all.solutions.length > 1 && (
              <div className={s.solutionNav}>
                <Button variant="secondary" label={T.prevSolution} onClick={() => solveIt(-1)}>
                  ◀
                </Button>
                <Counter label={T.solutionLabel} value={T.fraction(solIndex + 1, all.solutions.length, all.complete)} />
                <Button variant="secondary" label={T.nextSolution} onClick={() => solveIt(1)}>
                  ▶
                </Button>
              </div>
            )}
            <div className={s.actions}>
              {review ? (
                <Button shortcut="R" onClick={restart} autoFocus>
                  {T.restart}
                </Button>
              ) : (
                <>
                  <Button shortcut={T.keys.space} onClick={next} autoFocus>
                    {T.nextLevel}
                  </Button>
                  <Button variant="secondary" shortcut="R" onClick={restart}>
                    {T.restart}
                  </Button>
                </>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
