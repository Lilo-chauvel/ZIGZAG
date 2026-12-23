import { act, fireEvent, render, screen } from "@testing-library/react";
import { DIRS, type Dir } from "../core/types";
import { newTuto3 } from "../core/tuto";
import { addWin, allMisses, allWins, saveDifficulty } from "../store/palmares";
import { markTutoDone, nextTuto } from "../store/tuto";
import { App } from "./App";
import { ARROWS } from "./components/controls";
import { T } from "./texts";

const KEYS = { haut: "ArrowUp", bas: "ArrowDown", gauche: "ArrowLeft", droite: "ArrowRight" } as const;
/** Avance pas à pas : chaque étape d'animation planifie la suivante depuis un effet React. */
const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 25) act(() => void vi.advanceTimersByTime(25));
};
const cue = () => document.querySelector("[data-cue]")?.getAttribute("data-cue") as Dir | undefined;
const press = (d: Dir) => fireEvent.keyDown(window, { key: KEYS[d] });
const onMenu = () => screen.queryByRole("button", { name: new RegExp(T.play) }) !== null;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

it("au premier lancement, le tuto 1 s'ouvre sans texte, avec le geste déjà montré", () => {
  const { container } = render(<App />);
  expect(onMenu()).toBe(false);
  expect(container.textContent).toBe("");
  expect(cue()).toBe("droite");
});

it("la consigne n'apparaît qu'après 4 s sans rien faire, et repart de zéro à chaque dash", () => {
  render(<App />);
  wait(3900);
  expect(screen.queryByText(T.tutoKey(ARROWS.droite))).toBeNull();
  wait(200);
  expect(screen.getByText(T.tutoKey(ARROWS.droite))).toBeTruthy();
  press("droite");
  wait(1000);
  expect(cue()).toBe("bas");
  expect(screen.queryByText(T.tutoKey(ARROWS.bas))).toBeNull();
  wait(4000);
  expect(screen.getByText(T.tutoKey(ARROWS.bas))).toBeTruthy();
});

it("suivre le geste montré remplit la grille, puis enchaîne sans bouton sur le tuto 2, où l'on revient au lancement suivant", () => {
  const { unmount } = render(<App />);
  for (let i = 0; i < 5; i++) {
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    press(cue()!);
    wait(1000);
  }
  expect(cue()).toBeUndefined();
  wait(2500);
  expect(screen.getByText(T.tutoFind)).toBeTruthy();
  unmount();
  render(<App />);
  expect(screen.getByText(T.tutoFind)).toBeTruthy();
});

it("se joue au doigt n'importe où sur l'écran, et le geste inverse annule", () => {
  render(<App />);
  const swipe = (d: Dir) => {
    const [dr, dc] = DIRS[d], el = screen.getByRole("main");
    // jsdom ne connaît pas PointerEvent : un MouseEvent du même nom porte les coordonnées.
    const pointer = (type: string, x: number, y: number) => fireEvent(el, new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
    pointer("pointerdown", 100, 100);
    pointer("pointerup", 100 + dc * 60, 100 + dr * 60);
    wait(1000);
  };
  swipe("droite");
  expect(cue()).toBe("bas");
  swipe("gauche");
  expect(cue()).toBe("droite");
});

it("quitté avant la fin, le tuto revient au lancement suivant", () => {
  const { unmount } = render(<App />);
  press("droite");
  wait(1000);
  unmount();
  render(<App />);
  expect(onMenu()).toBe(false);
});

it.each([
  ["a déjà gagné un niveau", () => addWin({ difficulty: "facile", seed: 1, moves: 3, date: 0 })],
  ["a déjà choisi une difficulté", () => saveDifficulty("facile")],
])("un joueur d'avant les tutos qui %s arrive au menu", (_, before) => {
  before();
  expect(nextTuto()).toBeNull();
  render(<App />);
  expect(onMenu()).toBe(true);
});

describe("tuto 2", () => {
  const dash = (...dirs: Dir[]) => dirs.forEach((d) => (press(d), wait(1000)));
  const button = (name: string) => screen.queryByRole("button", { name: new RegExp(name) });
  const count = (n: number) => screen.queryByText(`${n} / 13`) !== null;
  const open = () => {
    markTutoDone(1);
    return render(<App />);
  };

  it("s'ouvre sur sa phrase et l'anneau d'arrivée, sans mot sur la grille ; la phrase s'efface au premier dash", () => {
    const { container } = open();
    expect(screen.getByText(T.tutoFind)).toBeTruthy();
    expect(container.querySelector("svg text")).toBeNull();
    expect(container.querySelector("[data-goal]")?.getAttribute("data-goal")).toBe("2,2");
    expect(cue()).toBeUndefined();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    wait(6000);
    expect(cue()).toBeUndefined();
    dash("haut");
    expect(screen.queryByText(T.tutoFind)).toBeNull();
    expect(container.querySelector("[data-goal]")).not.toBeNull();
  });

  it("grille remplie : on passe au tuto 3 sans bouton, et on y revient au lancement suivant", () => {
    const { unmount } = open();
    dash("haut", "droite", "bas", "gauche", "haut", "droite");
    wait(2500);
    expect(screen.getByText(T.tutoPlay)).toBeTruthy();
    unmount();
    render(<App />);
    expect(screen.getByText(T.tutoPlay)).toBeTruthy();
  });

  it("bloqué : le geste inverse annule, Recommencer ramène au départ", () => {
    open();
    dash("bas", "droite", "haut", "gauche");
    expect(screen.getByText(T.stuck)).toBeTruthy();
    expect(screen.getByText(T.undoHint(ARROWS.droite))).toBeTruthy();
    dash("droite");
    expect(screen.queryByText(T.stuck)).toBeNull();
    fireEvent.click(button(T.restart)!);
    expect(count(1)).toBe(true);
  });

  it("Indice arrive au 3e essai raté et montre le prochain dash", () => {
    open();
    for (let i = 0; i < 3; i++) {
      expect(button(T.tutoHint)).toBeNull();
      dash("haut");
      fireEvent.click(button(T.restart)!);
    }
    fireEvent.click(button(T.tutoHint)!);
    expect(cue()).toBe("haut");
    expect(screen.getByText(T.tutoKey(ARROWS.haut))).toBeTruthy();
    dash("haut");
    expect(cue()).toBeUndefined();
  });

  it("toucher le départ recommence", () => {
    const { container } = open();
    dash("haut");
    // Cases libres dans l'ordre de lecture : le départ [1,1] est la quatrième.
    fireEvent.click(container.querySelectorAll("main svg > g[class*=free], main svg > g[class*=green], main svg > g[class*=trail]")[3]);
    expect(count(1)).toBe(true);
  });
});

/** Pendant la glissade d'un premier dash : un deuxième, mis en attente, puis Recommencer. */
const restartWithQueue = (first: Dir, queued: Dir) => {
  press(first);
  press(queued);
  fireEvent.keyDown(window, { key: "r" });
  wait(1500);
};

it("tuto 2 : Recommencer oublie le dash en attente", () => {
  markTutoDone(1);
  render(<App />);
  restartWithQueue("haut", "bas"); // depuis le départ, « bas » serait un vrai dash
  expect(screen.getByText("1 / 13")).toBeTruthy();
});

it("tuto 2 : une touche maintenue enfoncée n'annule pas un dash", () => {
  markTutoDone(1);
  render(<App />);
  press("haut");
  wait(1000);
  fireEvent.keyDown(window, { key: KEYS.bas, repeat: true });
  wait(1000);
  expect(screen.getByText("2 / 13")).toBeTruthy();
});

it("un joueur d'avant les tutos 2 et 3 ne les voit pas apparaître", () => {
  localStorage.setItem("snake-like/tuto/v1", "true"); // ancien format : tuto 1 réussi
  render(<App />);
  expect(onMenu()).toBe(true);
});

describe("tuto 3", () => {
  const RULES = [T.tutoRulePlaceKeys(T.keys.enter), T.tutoRuleDashKeys, T.tutoRuleFill];
  const dash = (...dirs: Dir[]) => dirs.forEach((d) => (press(d), wait(1000)));
  const button = (name: string) => screen.queryByRole("button", { name: new RegExp(name) });
  const count = (n: number) => screen.queryByText(`${n} / 22`) !== null;
  const open = () => {
    markTutoDone(2);
    return render(<App />);
  };
  /** Touche une case ; le plateau a une case libre par <g>, dans l'ordre de lecture. */
  const tap = (n: number) => {
    fireEvent.click(document.querySelectorAll("main svg > g[class*=free], main svg > g[class*=green], main svg > g[class*=trail]")[n]);
    wait(100);
  };
  const solution = newTuto3().all.solutions.find((x) => x.start.join() === "0,0")!.moves;

  it("s'ouvre sur sa phrase et les règles, qui restent sous la grille pendant la partie", () => {
    open();
    for (const text of [T.tutoPlay, ...RULES]) expect(screen.getByText(text)).toBeTruthy();
    expect(count(0)).toBe(true);
    tap(0);
    dash("droite");
    expect(screen.queryByText(T.tutoPlay)).toBeNull();
    for (const text of RULES) expect(screen.getByText(text)).toBeTruthy();
    expect(cue()).toBeUndefined();
  });

  it("met en avant la règle du moment : le départ, le dash, puis tout remplir jusqu'à la victoire", () => {
    open();
    const now = () => [...document.querySelectorAll("ol li[class*=now]")].map((li) => li.textContent);
    expect(now()).toEqual([RULES[0]]);
    tap(0);
    expect(now()).toEqual([RULES[1]]);
    for (const d of solution) {
      dash(d);
      expect(now()).toEqual([RULES[2]]);
    }
  });

  it("le départ se pose au doigt ou au clavier, et se déplace tant qu'aucun dash n'est joué", () => {
    const { container } = open();
    const ghost = () => container.querySelector("[data-ghost]")?.getAttribute("data-ghost");
    expect(ghost()).toBe("2,2");
    press("haut");
    expect(ghost()).toBe("1,2");
    fireEvent.keyDown(window, { key: "Enter" });
    wait(100);
    expect(ghost()).toBeUndefined();
    expect(count(1)).toBe(true);
    tap(0);
    dash("droite");
    expect(count(5)).toBe(true);
    tap(0);
    expect(ghost()).toBe("0,0");
  });

  it("Recommencer oublie le dash en attente : il ne déplace pas la case visée", () => {
    const { container } = open();
    tap(0);
    restartWithQueue("droite", "bas");
    expect(container.querySelector("[data-ghost]")?.getAttribute("data-ghost")).toBe("0,0");
  });

  it("R ne coupe pas l'animation de victoire", () => {
    open();
    tap(0);
    dash(...solution.slice(0, -1));
    press(solution.at(-1)!);
    fireEvent.keyDown(window, { key: "r" });
    wait(3500);
    expect(screen.getByText(T.perfect)).toBeTruthy();
  });

  it("toucher le départ recommence, où qu'il soit sur la grille", () => {
    open();
    tap(1); // ligne 0, colonne 1
    dash("bas");
    expect(count(3)).toBe(true);
    tap(0); // une autre case ne fait rien
    expect(count(3)).toBe(true);
    tap(1);
    expect(count(0)).toBe(true);
  });

  it("grille remplie : écran de victoire, puis le menu ; rien n'est ajouté à l'historique et les tutos ne reviennent pas", () => {
    const { unmount } = open();
    tap(0);
    dash(...solution);
    wait(2500);
    expect(screen.getByText(T.perfect)).toBeTruthy();
    fireEvent.click(button(T.tutoContinue)!);
    expect(onMenu()).toBe(true);
    expect([...allWins(), ...allMisses()]).toEqual([]);
    unmount();
    render(<App />);
    expect(onMenu()).toBe(true);
  });

  it("Indice arrive au 3e essai raté, joue une solution sans que le joueur puisse la troubler, puis laisse réessayer", () => {
    open();
    for (let i = 0; i < 3; i++) {
      expect(button(T.hint)).toBeNull();
      tap(0);
      dash("droite");
      fireEvent.click(button(T.restart)!);
    }
    fireEvent.click(button(T.hint)!);
    expect(screen.getByText(T.hintPlaying)).toBeTruthy();
    press("gauche");
    tap(3);
    wait(12000);
    expect(screen.getByText(T.solved)).toBeTruthy();
    fireEvent.click(button(T.restart)!);
    tap(0);
    dash(...solution);
    wait(2500);
    expect(screen.getByText(T.clear)).toBeTruthy();
  });
});

it.each([
  ["?tuto=1", () => expect(cue()).toBe("droite")],
  ["?tuto=2", () => expect(screen.getByText(T.tutoFind)).toBeTruthy()],
  ["?tuto=3", () => expect(screen.getByText(T.tutoPlay)).toBeTruthy()],
  ["?tuto=9", () => expect(onMenu()).toBe(true)],
])("%s rouvre un tuto même quand ils sont finis", (search, check) => {
  markTutoDone(3);
  window.history.replaceState(null, "", `/${search}`);
  render(<App />);
  check();
});
