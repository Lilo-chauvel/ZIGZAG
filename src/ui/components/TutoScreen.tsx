import { useRef, type ReactNode } from "react";
import { dirBetween, dirsOf } from "../../core/game";
import type { TutoRun } from "../hooks/useTuto";
import s from "../screens/Tuto.module.css";
import { T } from "../texts";
import { TileBoard, type TileBoardProps } from "./TileBoard";
import { ringOrigin, WinRing } from "./WinRing";

const TUTOS = [1, 2, 3];

interface Props extends Pick<TileBoardProps, "goal" | "ghost" | "labels" | "onCellClick"> {
  run: TutoRun;
  /** À droite des points de progression. */
  count?: ReactNode;
  /** Au-dessus du plateau. */
  title?: ReactNode;
  /** Sous le plateau. */
  children: ReactNode;
}

/** Écran clair des tutos : progression, plateau et personnage, anneau de victoire. */
export function TutoScreen({ run, count, title, children, ...board }: Props) {
  const { step, game, slide, sliding, win, swipe } = run;
  const svgRef = useRef<SVGSVGElement>(null);
  const { shown, ahead, stepMs } = slide;
  const from = shown[shown.length - 1], to = ahead[ahead.length - 1];
  // Poser le départ n'est pas une course : le personnage n'était nulle part.
  const running = sliding && from !== undefined && from !== to;
  const celebrating = win.stage === "anneau" || win.stage === "fin";
  const ring = win.stage === "anneau" && svgRef.current ? ringOrigin(game.grid, game.path, svgRef.current.getBoundingClientRect()) : null;

  return (
    <main className={s.screen} {...swipe}>
      <div className={s.header}>
        <div className={s.dots} role="img" aria-label={T.tutoStep(step, TUTOS.length)}>
          {TUTOS.map((n) => (
            <span key={n} className={[s.dot, n < step ? s.dotDone : n === step ? s.dotCurrent : ""].join(" ")} />
          ))}
        </div>
        {count}
      </div>
      {title}
      <div className={s.board}>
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
          {...board}
        />
      </div>
      {ring && <WinRing {...ring} />}
      {children}
    </main>
  );
}
