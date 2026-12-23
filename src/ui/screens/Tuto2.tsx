import { useReducer } from "react";
import { undoDir } from "../../core/game";
import { canHintTuto2, newTuto2, reduceTuto2, TUTO2_GOAL } from "../../core/tuto";
import type { Cell } from "../../core/types";
import { ARROWS, Button } from "../components/controls";
import { SwipeCue } from "../components/SwipeCue";
import { TutoScreen } from "../components/TutoScreen";
import { useTuto } from "../hooks/useTuto";
import { T } from "../texts";
import s from "./Tuto.module.css";

/** Les mots sont écrits sur les buissons voisins, pour laisser le chemin libre. */
const LABELS: { cell: Cell; text: string }[] = [
  { cell: [1, 0], text: T.tutoStart },
  { cell: [1, 2], text: T.tutoGoal },
];

/** Tuto 2 : départ et arrivée sont montrés, le joueur cherche le chemin seul. Indice après 3 essais ratés. */
export function Tuto2({ onDone }: { onDone: () => void }) {
  const [state, dispatch] = useReducer(reduceTuto2, undefined, newTuto2);
  const { game } = state;
  const restart = () => {
    run.clearQueue();
    dispatch({ type: "recommencer" });
  };
  const hint = () => {
    if (run.sliding) return;
    run.clearQueue();
    dispatch({ type: "indice" });
  };
  const run = useTuto({
    step: 2,
    game,
    play: (dir) => dispatch({ type: "glisser", dir, now: Date.now() }),
    onDone,
    keys: { restart, h: hint },
  });
  const { sliding, won, win, touch, slide } = run;

  const started = game.moveEnds.length > 0;
  const stuck = !sliding && game.phase === "bloqué";
  const cue = sliding ? null : state.cue;
  // L'aide gagnée par un blocage attend que le personnage soit arrivé.
  const helped = canHintTuto2(state) && !(sliding && game.phase === "bloqué");
  const undo = undoDir(game);
  const done = win.stage === "anneau" || win.stage === "fin";

  // Toucher le départ = Recommencer, comme dans les niveaux.
  const touchCell = ([r, c]: Cell) => {
    if (run.swiped.current || sliding || !started) return;
    if (r === game.path[0][0] && c === game.path[0][1]) restart();
  };

  return (
    <TutoScreen
      run={run}
      count={
        <span className={[s.count, stuck ? s.danger : done ? s.success : started ? "" : s.muted].join(" ")}>
          {slide.visible} / {game.cells}
        </span>
      }
      title={<h1 className={s.title}>{!started && state.attempts === 0 && T.tutoFind}</h1>}
      goal={won && !sliding ? null : TUTO2_GOAL}
      labels={started || cue ? [] : LABELS}
      onCellClick={touchCell}
    >
      <section className={s.foot} aria-live="polite">
        {cue && (
          <>
            <div className={s.cue}>
              <SwipeCue dir={cue} />
            </div>
            <p className={s.help}>{touch ? T.tutoSwipe(cue) : T.tutoKey(ARROWS[cue])}</p>
          </>
        )}
        {stuck && (
          <>
            <h2 className={s.headline}>{T.stuck}</h2>
            <p className={[s.help, s.muted].join(" ")}>
              {helped ? T.tutoHelp : undo && (touch ? T.undoHintTouch(undo) : T.undoHint(ARROWS[undo]))}
            </p>
          </>
        )}
        {!won && (helped || started) && (
          <div className={s.actions}>
            {helped && (
              <Button variant={stuck ? "primary" : "secondary"} shortcut={touch ? undefined : "H"} onClick={hint}>
                {T.tutoHint}
              </Button>
            )}
            {started && (
              <Button variant={stuck && !helped ? "primary" : "secondary"} shortcut={touch ? undefined : "R"} onClick={restart}>
                {T.restart}
              </Button>
            )}
          </div>
        )}
      </section>
    </TutoScreen>
  );
}
