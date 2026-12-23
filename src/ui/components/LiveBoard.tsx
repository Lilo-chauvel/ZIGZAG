import { useRef } from "react";
import { dirBetween, dirsOf, type GameState } from "../../core/game";
import type { useSlide } from "../hooks/useSlide";
import type { useWinSequence } from "../hooks/useWinSequence";
import { TileBoard, type TileBoardProps } from "./TileBoard";
import { ringOrigin, WinRing } from "./WinRing";

interface Props extends Pick<TileBoardProps, "goal" | "ghost" | "labels" | "onCellClick" | "onCellHover"> {
  game: GameState;
  slide: ReturnType<typeof useSlide>;
  win: ReturnType<typeof useWinSequence>;
}

/** Le plateau d'une partie en cours, dans les tutos comme dans les niveaux : course du personnage, puis victoire. */
export function LiveBoard({ game, slide, win, ...board }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const { shown, ahead, sliding, stepMs } = slide;
  const from = shown[shown.length - 1], to = ahead[ahead.length - 1];
  // Poser le départ n'est pas une course : le personnage n'était nulle part.
  const running = sliding && from !== undefined && from !== to;
  const celebrating = win.stage === "anneau" || win.stage === "fin";
  const ring = win.stage === "anneau" && svgRef.current ? ringOrigin(game.grid, game.path, svgRef.current.getBoundingClientRect()) : null;

  return (
    <>
      <TileBoard
        ref={svgRef}
        grid={game.grid}
        path={ahead}
        greenUpTo={win.greenUpTo}
        // Tant que la course s'affiche, on montre l'état « en jeu » ; la victoire attend le repassage en vert.
        phase={celebrating ? "gagné" : !sliding && game.phase === "bloqué" ? "bloqué" : "jeu"}
        facing={running ? dirBetween(from, to) : (dirsOf(game).at(-1) ?? null)}
        running={running}
        stepMs={stepMs}
        route={win.stage === "fin"}
        {...board}
      />
      {ring && <WinRing {...ring} />}
    </>
  );
}
