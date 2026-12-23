import { useEffect, useState } from "react";
import type { Difficulty } from "../core/types";
import { lastDifficulty } from "../store/palmares";
import { clearCurrent, currentGame } from "../store/partie";
import { nextTuto, tutoFromUrl, type TutoStep } from "../store/tuto";
import { Game } from "./screens/Game";
import { Menu } from "./screens/Menu";
import { Palmares } from "./screens/Palmares";
import { Tuto1 } from "./screens/Tuto1";
import { Tuto2 } from "./screens/Tuto2";
import { Tuto3 } from "./screens/Tuto3";

/** `saved` : partie à reprendre, seulement sur l'écran ouvert au lancement. */
type Screen =
  | { name: "tuto"; step: TutoStep; saved?: unknown }
  | { name: "menu" }
  | { name: "jeu"; difficulty: Difficulty; seed: number; saved?: unknown }
  /** Niveau rouvert depuis l'historique : on y revient en sortant. */
  | { name: "revoir"; difficulty: Difficulty; seed: number; saved?: unknown }
  | { name: "palmares"; difficulty: Difficulty };

/** Numéro de grille : court, pour qu'il reste lisible (« Grille #4821 »). */
const newSeed = () => 1 + Math.floor(Math.random() * 99_999);

export function App() {
  const [screen, setScreen] = useState<Screen>(() => {
    // `?tuto=n` recommence toujours le tuto demandé.
    const asked = tutoFromUrl();
    if (asked) return { name: "tuto", step: asked };
    const current = currentGame();
    if (current) return { ...current, saved: current.state };
    const step = nextTuto();
    return step ? { name: "tuto", step } : { name: "menu" };
  });
  const [difficulty, setDifficulty] = useState<Difficulty>(() => lastDifficulty() ?? "normal");

  // Revenu au menu ou à l'Historique : plus rien à reprendre.
  const playing = screen.name !== "menu" && screen.name !== "palmares";
  useEffect(() => {
    if (!playing) clearCurrent();
  }, [playing]);

  const play = (d: Difficulty, seed = newSeed()) => {
    setDifficulty(d);
    setScreen({ name: "jeu", difficulty: d, seed });
  };
  const menu = () => setScreen({ name: "menu" });

  switch (screen.name) {
    case "tuto":
      if (screen.step === 1) return <Tuto1 saved={screen.saved} onDone={() => setScreen({ name: "tuto", step: 2 })} />;
      if (screen.step === 2) return <Tuto2 saved={screen.saved} onDone={() => setScreen({ name: "tuto", step: 3 })} />;
      return <Tuto3 saved={screen.saved} onDone={menu} />;
    case "menu":
      return <Menu initial={difficulty} onPlay={play} onPalmares={(d) => setScreen({ name: "palmares", difficulty: d })} />;
    case "palmares":
      return <Palmares initial={screen.difficulty} onMenu={menu} onReplay={(d, seed) => setScreen({ name: "revoir", difficulty: d, seed })} onPlay={play} />;
    case "revoir":
      return (
        <Game
          key={`revoir-${screen.difficulty}-${screen.seed}`}
          review
          difficulty={screen.difficulty}
          seed={screen.seed}
          saved={screen.saved}
          onMenu={() => setScreen({ name: "palmares", difficulty: screen.difficulty })}
          onNewGrid={() => play(screen.difficulty)}
        />
      );
    case "jeu":
      return (
        <Game
          key={`${screen.difficulty}-${screen.seed}`}
          difficulty={screen.difficulty}
          seed={screen.seed}
          saved={screen.saved}
          onMenu={menu}
          onNewGrid={() => play(screen.difficulty)}
        />
      );
  }
}
