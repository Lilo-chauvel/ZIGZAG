import { useEffect, useReducer, useState } from "react";
import { centerCell, moveCursor } from "../../core/cursor";
import { canPlace, undoDir } from "../../core/game";
import { canHint, isPerfect } from "../../core/level";
import { restoreLevel, saveLevel } from "../../core/save";
import { newTuto3, reduceTuto3 } from "../../core/tuto";
import type { Cell, Dir } from "../../core/types";
import { saveCurrent } from "../../store/partie";
import { ARROWS, Button } from "../components/controls";
import { TutoScreen } from "../components/TutoScreen";
import { useHintPlayback } from "../hooks/useHintPlayback";
import { useTuto } from "../hooks/useTuto";
import { T } from "../texts";
import s from "./Tuto.module.css";

/** Pause entre deux dashs d'Indice (ms) : le temps de suivre la solution. */
const HINT_PAUSE = 350;

/** Tuto 3 : le joueur est seul, comme dans un niveau. Il pose son départ ; les règles sont écrites sous la grille. */
export function Tuto3({ onDone, saved }: { onDone: () => void; saved?: unknown }) {
  const [level, dispatch] = useReducer(reduceTuto3, undefined, () => restoreLevel(newTuto3(), saved));
  useEffect(() => saveCurrent({ name: "tuto", step: 3 }, saveLevel(level)), [level]);
  const { game, solving, assisted } = level;
  // Case où le départ sera posé (clavier), comme dans les niveaux.
  const [cursor, setCursor] = useState<Cell>(() => centerCell(game.grid));
  const placing = game.phase === "placement";

  const place = (cell: Cell) => {
    setCursor(cell);
    dispatch({ type: "placer", cell, now: Date.now() });
  };
  const play = (dir: Dir) => {
    if (placing) setCursor((c) => moveCursor(game.grid, c, dir));
    else dispatch({ type: "glisser", dir, now: Date.now() });
  };
  const restart = () => {
    // Pas pendant l'animation de victoire.
    if (run.won && !ended) return;
    run.clearQueue();
    dispatch({ type: "recommencer" });
  };
  const hint = () => {
    if (run.sliding || run.won) return;
    run.clearQueue();
    dispatch({ type: "indice", now: Date.now() });
  };
  const run = useTuto({
    step: 3,
    game,
    play,
    keys: {
      restart,
      h: hint,
      space: () => ended && onDone(),
      enter: () => (placing ? place(cursor) : ended && onDone()),
    },
  });
  const { sliding, won, win, touch, slide } = run;
  useHintPlayback(level, sliding, run.reduced ? 0 : HINT_PAUSE, () => dispatch({ type: "dashIndice", now: Date.now() }));

  const ended = win.stage === "fin";
  const started = game.moveEnds.length > 0;
  const stuck = !sliding && game.phase === "bloqué";
  // L'aide gagnée par un blocage attend que le personnage soit arrivé.
  const helped = canHint(level) && !solving && !(sliding && game.phase === "bloqué");
  const undo = undoDir(game);

  // Avant le premier dash, toucher une case y pose le départ ; ensuite, toucher le départ = Recommencer.
  const touchCell = (cell: Cell) => {
    if (run.swiped.current || solving || sliding || won) return;
    if (canPlace(game)) return place(cell);
    if (cell[0] === game.path[0][0] && cell[1] === game.path[0][1]) restart();
  };

  const rules = [
    touch ? T.tutoRulePlace : T.tutoRulePlaceKeys(T.keys.enter),
    touch ? T.tutoRuleDash : T.tutoRuleDashKeys,
    T.tutoRuleFill,
  ];
  /** Règle mise en avant : poser le départ, dasher, puis tout remplir dès le premier dash et jusqu'à la fin. */
  const now = placing ? 0 : started || solving ? 2 : 1;

  return (
    <TutoScreen
      run={run}
      count={
        <span className={[s.count, stuck ? s.danger : win.stage === "anneau" || ended ? s.success : placing ? s.muted : ""].join(" ")}>
          {slide.visible} / {game.cells}
        </span>
      }
      title={<h1 className={[s.title, s.titleShort].join(" ")}>{!started && level.attempts === 0 && T.tutoPlay}</h1>}
      ghost={placing ? cursor : null}
      onCellClick={touchCell}
    >
      <section className={[s.foot, s.footRules].join(" ")}>
        {!stuck && !ended && (
          <ol className={s.rules}>
            {rules.map((rule, i) => (
              <li key={i} className={i === now ? s.now : undefined}>
                {rule}
              </li>
            ))}
          </ol>
        )}
        <div aria-live="polite">
          {solving && <p className={s.help}>{T.hintPlaying}</p>}
          {stuck && (
            <>
              <h2 className={s.headline}>{T.stuck}</h2>
              <p className={[s.help, s.muted].join(" ")}>
                {helped ? T.tutoHelp : undo && (touch ? T.undoHintTouch(undo) : T.undoHint(ARROWS[undo]))}
              </p>
            </>
          )}
          {ended && (
            <>
              <h2 className={s.headline}>{assisted ? T.solved : isPerfect(level) ? T.perfect : T.clear}</h2>
              <p className={[s.help, s.muted].join(" ")}>{T.tutoEnd}</p>
            </>
          )}
        </div>
        {ended ? (
          <div className={s.actions}>
            <Button shortcut={touch ? undefined : T.keys.space} onClick={onDone}>
              {T.tutoContinue}
            </Button>
            {assisted && (
              <Button variant="secondary" shortcut={touch ? undefined : "R"} onClick={restart}>
                {T.restart}
              </Button>
            )}
          </div>
        ) : (
          !won &&
          !solving &&
          (helped || started) && (
            <div className={s.actions}>
              {helped && (
                <Button variant={stuck ? "primary" : "secondary"} shortcut={touch ? undefined : "H"} onClick={hint}>
                  {T.hint}
                </Button>
              )}
              {started && (
                <Button variant={stuck && !helped ? "primary" : "secondary"} shortcut={touch ? undefined : "R"} onClick={restart}>
                  {T.restart}
                </Button>
              )}
            </div>
          )
        )}
      </section>
    </TutoScreen>
  );
}
