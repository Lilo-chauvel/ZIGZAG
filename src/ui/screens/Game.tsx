import { useEffect, useMemo, useReducer, useRef, useState, type PointerEvent } from "react";
import { centerCell, moveCursor } from "../../core/cursor";
import { availableDirs, canPlace, dirsOf, newGame, reduce } from "../../core/game";
import { DIFFICULTIES, allSolutions, generate } from "../../core/grid";
import type { Cell, Difficulty, Dir } from "../../core/types";
import { addFoundSolution, addMiss, addWin, foundSolutions } from "../../store/palmares";
import { Board } from "../components/Board";
import { ArrowPad, Button, Counter, Hint, Hud } from "../components/controls";
import { ringOrigin, WinRing } from "../components/WinRing";
import { useKeyboard } from "../hooks/useKeyboard";
import { cssMs, useReducedMotion } from "../hooks/useReducedMotion";
import { useSlide } from "../hooks/useSlide";
import { useTouch } from "../hooks/useTouch";
import { useWinSequence } from "../hooks/useWinSequence";
import { T } from "../texts";
import s from "./screens.module.css";

/** Nombre d'essais ratés avant de proposer SOLVE. */
const SOLVE_AFTER = 3;

interface Props {
  difficulty: Difficulty;
  seed: number;
  /** Quitter : vers le menu, ou vers l'historique en mode revoir. */
  onMenu: () => void;
  /** Absent = mode revoir (stage rouvert depuis l'historique) : pas de NEXT STAGE, rien d'ajouté à l'historique. */
  onNewGrid?: () => void;
}

export function Game({ difficulty, seed, onMenu, onNewGrid }: Props) {
  const review = !onNewGrid;
  const gen = useMemo(() => generate(difficulty, seed), [difficulty, seed]);
  // Toutes les solutions (quelques ms au pire) : « une solution sur X », minimum de dashs.
  const all = useMemo(() => allSolutions(gen.grid), [gen]);
  const [state, dispatch] = useReducer(reduce, undefined, () => newGame(gen.grid, difficulty, seed));
  // Curseur de placement (clavier et souris) : la case où le START sera posé.
  const [cursor, setCursor] = useState<Cell>(() => centerCell(gen.grid));
  const reduced = useReducedMotion();
  const touch = useTouch();
  const { visible, sliding } = useSlide(state.path.length, reduced);
  const won = state.phase === "gagné";
  const win = useWinSequence(won && !sliding, state.path.length, reduced);
  const svgRef = useRef<SVGSVGElement>(null);
  const dirs = dirsOf(state);
  const conf = DIFFICULTIES[difficulty];
  // SOLVE : rejoue les solutions de allSolutions(), la plus courte d'abord ; ◀ ▶ passent à la voisine.
  // `solving` = dashs restant à jouer ; une partie assistée n'entre pas au Palmarès (un seul Miss par stage).
  const [solving, setSolving] = useState<Dir[] | null>(null);
  const [assisted, setAssisted] = useState(false);
  const [solIndex, setSolIndex] = useState(0);
  const solveRecorded = useRef(false);
  // Solutions différentes déjà trouvées sur ce stage, et ce qu'était la dernière victoire.
  const [found, setFound] = useState(() => foundSolutions(difficulty, seed).size);
  const [findStatus, setFindStatus] = useState<"new" | "already" | "seen" | null>(null);
  // Mode revoir : solutions montrées par SOLVE pendant cette visite ; les rejouer ne compte pas.
  const shown = useRef(new Set<string>());
  const keyOf = (start: Cell, moves: Dir[]) => `${start}:${moves}`;
  const foundLabel = T.fraction(found, all.solutions.length, all.complete);
  // Essais ratés sur ce stage (GAME OVER, ou RETRY après au moins un dash) : SOLVE n'est proposé qu'à partir de 3,
  // sauf en mode revoir où il l'est tout de suite.
  const [attempts, setAttempts] = useState(0);
  const canSolve = review || attempts >= SOLVE_AFTER;
  useEffect(() => {
    if (state.phase === "bloqué") setAttempts((n) => n + 1);
  }, [state.phase]);
  // PERFECT! seulement du premier coup : aucun essai raté avant, aucun REWIND pendant.
  const perfect = attempts === 0 && state.rewinds === 0 && shown.current.size === 0;

  // Tant que la glissade s'affiche, on montre l'état « en jeu ».
  const shownPhase = sliding && state.phase !== "placement" ? "jeu" : state.phase;
  const boardPhase = won && (win.stage === "anneau" || win.stage === "fin") ? "gagné" : shownPhase === "gagné" ? "jeu" : shownPhase;
  const ended = win.stage === "fin";

  // Enregistre la victoire une seule fois.
  const saved = useRef(false);
  useEffect(() => {
    if (!won || saved.current || state.startedAt == null || state.endedAt == null) return;
    saved.current = true;
    if (assisted) {
      if (review || solveRecorded.current) return;
      solveRecorded.current = true;
      return addMiss({ difficulty, seed, outcome: "solve", left: 0, date: Date.now(), start: state.path[0], dirs: dirsOf(state) });
    }
    if (review && shown.current.has(keyOf(state.path[0], dirsOf(state)))) return setFindStatus("seen");
    // Avant addWin : foundSolutions() compte aussi les victoires enregistrées.
    setFindStatus(addFoundSolution(difficulty, seed, state.path[0], dirsOf(state)) ? "new" : "already");
    if (!review) addWin({ difficulty, seed, moves: state.moveEnds.length, date: Date.now(), start: state.path[0], dirs: dirsOf(state) });
    setFound(foundSolutions(difficulty, seed).size);
  }, [review, won, assisted, state, difficulty, seed]);
  useEffect(() => {
    if (!won) saved.current = false;
  }, [won]);

  const leave = (then: () => void) => {
    if (!review && !won && state.path.length > 0 && !solveRecorded.current) {
      addMiss({ difficulty, seed, outcome: assisted ? "solve" : "abandon", left: state.cells - state.path.length, date: Date.now(), start: state.path[0], dirs: dirsOf(state) });
    }
    then();
  };
  // Une touche pressée pendant une glissade est jouée dès qu'elle se termine.
  const queued = useRef<Dir | null>(null);
  const move = (dir: Dir) => {
    if (solving) return;
    if (assisted && ended && (dir === "gauche" || dir === "droite")) return browse(dir === "gauche" ? -1 : 1);
    if (state.phase === "placement") return setCursor((c) => moveCursor(state.grid, c, dir));
    if (state.phase !== "jeu") return;
    if (sliding) queued.current = dir;
    else dispatch({ type: "glisser", dir, now: Date.now() });
  };
  useEffect(() => {
    if (sliding || !queued.current) return;
    const dir = queued.current;
    queued.current = null;
    if (state.phase === "jeu") dispatch({ type: "glisser", dir, now: Date.now() });
  }, [sliding, state.phase]);
  const undo = () => !sliding && !solving && dispatch({ type: "annuler" });
  const restart = () => {
    if (solving || (won && !ended)) return;
    // Un GAME OVER est déjà compté : RETRY ensuite ne compte pas deux fois le même essai.
    if (state.moveEnds.length > 0 && state.phase === "jeu") setAttempts((n) => n + 1);
    // Mode revoir : après SOLVE, RETRY rend la main au joueur (partie normale).
    if (review) setAssisted(false);
    dispatch({ type: "recommencer" });
  };
  const solveIt = (index = 0) => {
    if (solving || !canSolve || (won && !(assisted && ended))) return;
    const sol = all.solutions[index];
    if (review) shown.current.add(keyOf(sol.start, sol.moves));
    setAssisted(true);
    setSolIndex(index);
    queued.current = null;
    dispatch({ type: "recommencer" });
    dispatch({ type: "placer", cell: sol.start, now: Date.now() });
    setSolving(sol.moves);
  };
  /** Sur l'écran SOLVED : rejoue la solution précédente (-1) ou suivante (+1), en boucle. */
  const browse = (delta: number) => {
    const n = all.solutions.length;
    if (n > 1) solveIt((solIndex + delta + n) % n);
  };
  // Joue le dash suivant de la solution une fois la glissade précédente affichée.
  useEffect(() => {
    if (!solving || sliding) return;
    if (state.phase !== "jeu" || solving.length === 0) return setSolving(null);
    const t = setTimeout(() => {
      dispatch({ type: "glisser", dir: solving[0], now: Date.now() });
      setSolving(solving.slice(1));
    }, reduced ? 0 : cssMs("--step-duration", 55) * 3);
    return () => clearTimeout(t);
  }, [solving, sliding, state.phase, reduced]);
  const place = (cell: Cell) => {
    if (solving) return;
    setCursor(cell);
    dispatch({ type: "placer", cell, now: Date.now() });
  };
  // Départ posé mais aucun dash joué : on peut encore le déplacer en touchant une autre case.
  const canMoveStart = canPlace(state) && !solving && !sliding;
  // Toucher la grille : déplacer le départ tant qu'aucun dash n'est joué, sinon toucher le départ = RETRY.
  const touchCell = (cell: Cell) => {
    if (swiped.current) return;
    if (canMoveStart) return place(cell);
    if (solving || sliding || state.moveEnds.length === 0) return;
    const [r, c] = state.path[0];
    if (cell[0] === r && cell[1] === c) restart();
  };

  // Après une partie : stage suivant, ou en mode revoir un nouvel essai sur le même stage.
  const next = () => (onNewGrid ? leave(onNewGrid) : restart());

  useKeyboard({
    dir: move,
    undo,
    restart,
    space: () => (state.phase === "placement" ? place(cursor) : (ended || state.phase === "bloqué") && next()),
    enter: () => (state.phase === "placement" ? place(cursor) : ended && next()),
    escape: () => leave(onMenu),
    h: () => solveIt(),
  });

  // Glisser du doigt sur le plateau (mobile).
  // `swiped` évite qu'un glissement commencé et fini sur la même case compte aussi comme un tap.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onDown = (e: PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };
  const onUp = (e: PointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    swiped.current = true;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "droite" : "gauche") : dy > 0 ? "bas" : "haut");
  };

  const ring = win.stage === "anneau" && svgRef.current ? ringOrigin(state.grid, state.path, svgRef.current.getBoundingClientRect()) : null;

  const left = state.cells - state.path.length;
  const tone = state.phase === "placement" ? "muted" : shownPhase === "bloqué" ? "danger" : ended ? "success" : "ink";

  return (
    <main className={s.screen}>
      <div className={s.topBar}>
        <Hint k="Échap" onClick={() => leave(onMenu)}>
          {review ? T.backToHistory : T.menu}
        </Hint>
        <span className={s.seed}>{T.stage(seed)}</span>
      </div>
      {review ? (
        <div className={s.hudRow}>
          <Counter label={T.solutionsLabel} value={foundLabel} tone="success" />
          <Counter label={`${T.review} · ${T.difficulties[difficulty]} · ${conf.size} × ${conf.size}`} value={`${visible} / ${state.cells}`} tone={tone} align="end" />
        </div>
      ) : (
        <Hud caption={`${T.difficulties[difficulty]} · ${conf.size} × ${conf.size}`} value={`${visible} / ${state.cells}`} tone={tone} />
      )}

      <div className={s.boardWrap} onPointerDown={onDown} onPointerUp={onUp}>
        <Board
          ref={svgRef}
          grid={state.grid}
          path={state.path.slice(0, visible)}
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
              <Hint k="Espace">{T.start}</Hint>
              {canSolve && (
                <Hint k="H" onClick={() => solveIt()}>
                  {T.solve}
                </Hint>
              )}
            </div>
          </>
        )}

        {shownPhase === "jeu" && (
          <>
            <p className={s.body}>{solving ? T.solving : touch ? T.playingTouch : T.playing}</p>
            {canMoveStart && state.phase === "jeu" && <p className={s.body}>{touch ? T.changeStartTouch : T.changeStart}</p>}
            <div className={s.controls}>
              <ArrowPad available={sliding || solving ? [] : availableDirs(state)} last={dirs.at(-1) ?? null} onDir={solving ? undefined : move} />
              {!solving && (
                <div className={s.stack}>
                  <Hint k="⌫" onClick={undo}>
                    {T.rewind}
                  </Hint>
                  <Hint k="R" onClick={restart}>
                    {T.retry}
                  </Hint>
                  {canSolve && (
                    <Hint k="H" onClick={() => solveIt()}>
                      {T.solve}
                    </Hint>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {shownPhase === "bloqué" && (
          <>
            <h2 className={s.headline}>{T.gameOver}</h2>
            <p className={s.body}>{T.gameOverBody(left)}</p>
            <div className={s.actions}>
              <Button shortcut="⌫" onClick={undo} autoFocus>
                {T.rewind}
              </Button>
              <Button variant="secondary" shortcut="R" onClick={restart}>
                {T.retry}
              </Button>
              {canSolve && (
                <Button variant="secondary" shortcut="H" onClick={() => solveIt()}>
                  {T.solve}
                </Button>
              )}
              {!review && (
                <Button variant="secondary" shortcut="Espace" onClick={next}>
                  {T.nextStage}
                </Button>
              )}
            </div>
          </>
        )}

        {ended && state.startedAt != null && state.endedAt != null && (
          <>
            <h2 className={s.headline}>{assisted ? T.solved : perfect ? T.perfect : T.clear}</h2>
            <p className={s.body}>{T.clearBody(state.cells, state.moveEnds.length, all.minMoves)}</p>
            {!assisted && (
              <div className={s.found}>
                <Counter label={T.solutionsLabel} value={foundLabel} tone="success" />
                {review && findStatus && (
                  <span className={[s.newFind, findStatus === "new" ? "" : s.alreadyFound].join(" ")}>
                    {findStatus === "new" ? T.newFind : findStatus === "already" ? T.alreadyFound : T.seenWithSolve}
                  </span>
                )}
              </div>
            )}
            {assisted && all.solutions.length > 1 && (
              <div className={s.solutionNav}>
                <Button variant="secondary" label={T.prevSolution} onClick={() => browse(-1)}>
                  ◀
                </Button>
                <Counter label={T.solutionLabel} value={T.fraction(solIndex + 1, all.solutions.length, all.complete)} />
                <Button variant="secondary" label={T.nextSolution} onClick={() => browse(1)}>
                  ▶
                </Button>
              </div>
            )}
            <div className={s.actions}>
              {review ? (
                <Button shortcut="R" onClick={restart} autoFocus>
                  {T.retry}
                </Button>
              ) : (
                <>
                  <Button shortcut="Espace" onClick={next} autoFocus>
                    {T.nextStage}
                  </Button>
                  <Button variant="secondary" shortcut="R" onClick={restart}>
                    {T.retry}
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
