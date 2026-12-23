import { useEffect, useReducer, useRef, useState } from "react";
import { reduce } from "../../core/game";
import { restoreGame, saveGame } from "../../core/save";
import { newTuto1, tuto1Cue } from "../../core/tuto";
import { saveCurrent } from "../../store/partie";
import { ARROWS } from "../components/controls";
import { SwipeCue } from "../components/SwipeCue";
import { TutoScreen } from "../components/TutoScreen";
import { useTuto } from "../hooks/useTuto";
import { T } from "../texts";
import s from "./Tuto.module.css";

/** Le geste est montré dès l'ouverture, puis un court instant après chaque dash. */
const CUE_DELAY = 250;
/** Sans action du joueur, la consigne s'écrit (3 à 5 s dans LILO-40). */
const HELP_DELAY = 4000;

/** Tuto 1 : apprendre le dash, sans texte. Le départ est posé, un geste animé montre le prochain dash. */
export function Tuto1({ onDone, saved }: { onDone: () => void; saved?: unknown }) {
  const [state, dispatch] = useReducer(reduce, undefined, () => restoreGame(newTuto1(), saved));
  useEffect(() => saveCurrent({ name: "tuto", step: 1 }, saveGame(state)), [state]);
  const run = useTuto({ step: 1, game: state, play: (dir) => dispatch({ type: "glisser", dir, now: Date.now() }), onDone });
  const { sliding, won, touch } = run;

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

  return (
    <TutoScreen run={run}>
      <div className={s.cue}>
        <SwipeCue dir={cue} />
      </div>
      <p className={s.help} aria-live="polite">
        {cue && help === "consigne" && (touch ? T.tutoSwipe(cue) : T.tutoKey(ARROWS[cue]))}
      </p>
    </TutoScreen>
  );
}
