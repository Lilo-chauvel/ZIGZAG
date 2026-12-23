import type { ReactNode } from "react";
import type { TutoRun } from "../hooks/useTuto";
import s from "../screens/Tuto.module.css";
import { T } from "../texts";
import { LiveBoard } from "./LiveBoard";
import type { TileBoardProps } from "./TileBoard";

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
  const { step, game, slide, win, swipe } = run;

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
        <LiveBoard game={game} slide={slide} win={win} {...board} />
      </div>
      {children}
    </main>
  );
}
