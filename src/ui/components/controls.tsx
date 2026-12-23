import type { ReactNode } from "react";
import type { Dir } from "../../core/types";
import { T } from "../texts";
import s from "./controls.module.css";

export const ARROWS: Record<Dir, string> = { haut: "↑", bas: "↓", gauche: "←", droite: "→" };

export function Key({ children, dir, active, disabled, undo }: { children?: ReactNode; dir?: Dir; active?: boolean; disabled?: boolean; undo?: boolean }) {
  return (
    <kbd className={[s.key, active ? s.keyActive : "", disabled && !active ? s.keyDisabled : "", undo ? s.keyUndo : ""].join(" ")}>
      {dir ? ARROWS[dir] : children}
    </kbd>
  );
}

/** Une touche et ce qu'elle fait, pour les aides en bas d'écran. Cliquable si `onClick` (mobile). */
export function Hint({ k, children, onClick }: { k: ReactNode; children: ReactNode; onClick?: () => void }) {
  const content = (
    <>
      <Key>{k}</Key>
      {children}
    </>
  );
  return onClick ? (
    <button type="button" className={[s.hint, s.hintButton].join(" ")} onClick={onClick}>
      {content}
    </button>
  ) : (
    <span className={s.hint}>{content}</span>
  );
}

/**
 * Pavé fléché en T inversé : direction jouée en Active, directions immobiles grisées, geste d'annulation (`undo`) en pointillés.
 * Touchable si `onDir` (mobile).
 */
export function ArrowPad({ available, last, undo = null, onDir }: { available: Dir[]; last: Dir | null; undo?: Dir | null; onDir?: (d: Dir) => void }) {
  const k = (d: Dir) => {
    const key = <Key dir={d} active={d === last} disabled={d !== undo && !available.includes(d)} undo={d === undo} />;
    return onDir ? (
      <button type="button" className={s.padButton} aria-label={d === undo ? T.undoTo(d) : T.dashTo(d)} onClick={() => onDir(d)}>
        {key}
      </button>
    ) : (
      key
    );
  };
  return (
    <div className={s.pad} aria-hidden={onDir ? undefined : true}>
      <div className={s.padRow}>{k("haut")}</div>
      <div className={s.padRow}>
        {k("gauche")}
        {k("bas")}
        {k("droite")}
      </div>
    </div>
  );
}

export function Button({
  children,
  shortcut,
  variant = "primary",
  wide,
  label,
  onClick,
  autoFocus,
}: {
  children: ReactNode;
  /** Nom accessible quand le contenu est un symbole (◀ ▶). */
  label?: string;
  shortcut?: string;
  variant?: "primary" | "secondary";
  wide?: boolean;
  onClick: () => void;
  autoFocus?: boolean;
}) {
  return (
    <button type="button" className={[s.button, s[variant], wide ? s.wide : ""].join(" ")} aria-label={label} onClick={onClick} autoFocus={autoFocus}>
      {children}
      {shortcut && <span className={s.shortcut}>{shortcut}</span>}
    </button>
  );
}

export function Tabs<Id extends string>({ items, value, onChange }: { items: { id: Id; label: string }[]; value: Id; onChange: (v: Id) => void }) {
  return (
    <div className={s.tabs} role="tablist">
      {items.map((it) => (
        <button key={it.id} type="button" role="tab" aria-selected={it.id === value} className={[s.tab, it.id === value ? s.tabSelected : ""].join(" ")} onClick={() => onChange(it.id)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Étiquette + chiffre en style compteur (DM Mono 20px) : « SOLUTIONS 3 / 12 ». */
export function Counter({ label, value, tone = "ink", align = "start" }: { label: string; value: string; tone?: "ink" | "muted" | "danger" | "success"; align?: "start" | "end" }) {
  return (
    <div className={[s.counterBlock, align === "end" ? s.counterEnd : ""].join(" ")}>
      <span className={s.caption}>{label}</span>
      <span className={[s.counter, s[tone]].join(" ")}>{value}</span>
    </div>
  );
}

export function Hud({ caption, value, tone = "ink" }: { caption: string; value?: string; tone?: "ink" | "muted" | "danger" | "success" }) {
  return (
    <div className={s.hud}>
      <span className={s.caption}>{caption}</span>
      {value && <span className={[s.counter, s[tone]].join(" ")}>{value}</span>}
    </div>
  );
}
