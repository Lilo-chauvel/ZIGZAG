import { useState } from "react";
import type { Difficulty } from "../core/types";
import { lastDifficulty } from "../store/palmares";
import { nextTuto, tutoFromUrl, type TutoStep } from "../store/tuto";
import { Game } from "./screens/Game";
import { Menu } from "./screens/Menu";
import { Palmares } from "./screens/Palmares";
import { Tuto1 } from "./screens/Tuto1";
import { Tuto2 } from "./screens/Tuto2";
import { Tuto3 } from "./screens/Tuto3";

type Screen =
  | { name: "tuto"; step: TutoStep }
  | { name: "menu" }
  | { name: "jeu"; difficulty: Difficulty; seed: number }
  /** Niveau rouvert depuis l'historique : on y revient en sortant. */
  | { name: "revoir"; difficulty: Difficulty; seed: number }
  | { name: "palmares"; difficulty: Difficulty };

/** Numéro de grille : court, pour qu'il reste lisible (« Grille #4821 »). */
const newSeed = () => 1 + Math.floor(Math.random() * 99_999);

export function App() {
  const [screen, setScreen] = useState<Screen>(() => {
    const step = tutoFromUrl() ?? nextTuto();
    return step ? { name: "tuto", step } : { name: "menu" };
  });
  const [difficulty, setDifficulty] = useState<Difficulty>(() => lastDifficulty() ?? "normal");

  const play = (d: Difficulty, seed = newSeed()) => {
    setDifficulty(d);
    setScreen({ name: "jeu", difficulty: d, seed });
  };
  const menu = () => setScreen({ name: "menu" });

  switch (screen.name) {
    case "tuto":
      if (screen.step === 1) return <Tuto1 onDone={() => setScreen({ name: "tuto", step: 2 })} />;
      if (screen.step === 2) return <Tuto2 onDone={() => setScreen({ name: "tuto", step: 3 })} />;
      return <Tuto3 onDone={menu} />;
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
          onMenu={menu}
          onNewGrid={() => play(screen.difficulty)}
        />
      );
  }
}
