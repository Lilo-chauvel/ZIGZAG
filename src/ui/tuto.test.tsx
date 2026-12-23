import { act, fireEvent, render, screen } from "@testing-library/react";
import { DIRS, type Dir } from "../core/types";
import { addWin, saveDifficulty } from "../store/palmares";
import { isFirstLaunch } from "../store/tuto";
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

it("suivre le geste montré remplit la grille, puis enchaîne sans bouton ; le tuto ne revient pas", () => {
  const { unmount } = render(<App />);
  for (let i = 0; i < 5; i++) {
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    press(cue()!);
    wait(1000);
  }
  expect(cue()).toBeUndefined();
  wait(2500);
  expect(onMenu()).toBe(true);
  unmount();
  render(<App />);
  expect(onMenu()).toBe(true);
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
  expect(isFirstLaunch()).toBe(false);
  render(<App />);
  expect(onMenu()).toBe(true);
});
