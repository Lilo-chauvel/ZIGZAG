import { act, fireEvent, render, screen } from "@testing-library/react";
import { generate } from "../core/grid";
import type { Dir } from "../core/types";
import { addMiss, list, listMisses, saveDifficulty } from "../store/palmares";
import { currentGame, saveCurrent } from "../store/partie";
import { markTutoDone } from "../store/tuto";
import { App } from "./App";
import { T } from "./texts";

const KEYS = { haut: "ArrowUp", bas: "ArrowDown", gauche: "ArrowLeft", droite: "ArrowRight" } as const;
const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 40) act(() => void vi.advanceTimersByTime(40));
};
const press = (d: Dir) => {
  fireEvent.keyDown(window, { key: KEYS[d] });
  wait(1200);
};
const seed = 42;
const { solution, cells } = generate("normal", seed);
const place = () => fireEvent.click(document.querySelector(`[data-cell="${solution.start.join()}"]`)!);
const onMenu = () => screen.queryByRole("button", { name: new RegExp(T.play) }) !== null;
/** Ferme l'app sans prévenir, puis la rouvre. */
let close = () => {};
const open = () => void (close = render(<App />).unmount);
const reopen = () => (close(), open());
const count = () => screen.getByText(new RegExp(`^\\d+ / ${cells}$`)).textContent;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.useFakeTimers();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** Ouvre le niveau 42 en Normal, depuis le menu. */
const start = () => {
  saveDifficulty("normal");
  vi.spyOn(Math, "random").mockReturnValue((seed - 1) / 99_999 + 1e-9);
  open();
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.play) }));
  expect(screen.getByText(T.level(seed))).toBeTruthy();
};

it("rouvre le niveau en cours avec ses dashs, et on peut le finir en Perfect", () => {
  start();
  place();
  press(solution.moves[0]);
  press(solution.moves[1]);
  const before = count();
  reopen();
  expect(screen.getByText(T.level(seed))).toBeTruthy();
  expect(count()).toBe(before);
  expect(listMisses("normal")).toEqual([]); // fermer l'app n'est pas abandonner
  solution.moves.slice(2).forEach(press);
  wait(6000);
  expect(screen.getByText(T.perfect)).toBeTruthy();

  // Fermée sur l'écran de victoire : on y revient, et rien n'est compté deux fois.
  reopen();
  wait(6000);
  expect(screen.getByText(T.perfect)).toBeTruthy();
  expect(list("normal")).toHaveLength(1);
});

it("fermée en pleine glissade, l'app garde le dash", () => {
  start();
  place();
  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  reopen();
  expect(Number(count()!.split(" ")[0])).toBeGreaterThan(1);
});

it("revenir au menu termine la partie : l'app rouvre sur le menu", () => {
  start();
  place();
  press(solution.moves[0]);
  fireEvent.keyDown(window, { key: "Escape" });
  expect(listMisses("normal")).toHaveLength(1);
  expect(currentGame()).toBeNull();
  reopen();
  expect(onMenu()).toBe(true);
});

it("un niveau rouvert depuis l'Historique est repris en mode Revoir", () => {
  addMiss({ difficulty: "normal", seed, outcome: "abandon", left: 3, date: 1 });
  saveCurrent({ name: "revoir", difficulty: "normal", seed }, null);
  open();
  place();
  press(solution.moves[0]);
  const before = count();
  reopen();
  expect(count()).toBe(before);
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.getByRole("heading", { name: T.history })).toBeTruthy();
  expect(currentGame()).toBeNull();
});

it("un tuto reprend au même dash ; ?tuto=1 le recommence", () => {
  open();
  press("droite");
  expect(document.querySelector("[data-cue]")?.getAttribute("data-cue")).toBe("bas");
  reopen();
  expect(document.querySelector("[data-cue]")?.getAttribute("data-cue")).toBe("bas");
  close();
  window.history.replaceState(null, "", "/?tuto=1");
  open();
  expect(document.querySelector("[data-cue]")?.getAttribute("data-cue")).toBe("droite");
});

it("le tuto 3 reprend avec le départ posé", () => {
  markTutoDone(2);
  open();
  fireEvent.click(document.querySelector('[data-cell="0,0"]')!);
  press("droite");
  reopen();
  expect(screen.getByText("5 / 22")).toBeTruthy();
});

it("une sauvegarde illisible n'empêche pas d'ouvrir le jeu", () => {
  saveDifficulty("normal");
  for (const raw of ["{", "3", '{"name":"jeu","difficulty":"dur","seed":1}', '{"name":"jeu","difficulty":"normal","seed":-1}', '{"name":"tuto","step":9}']) {
    localStorage.setItem("snake-like/partie/v1", raw);
    open();
    expect(onMenu()).toBe(true);
    close();
  }
});

it("sans stockage, on joue quand même", () => {
  for (const m of ["getItem", "setItem", "removeItem"] as const)
    vi.spyOn(Storage.prototype, m).mockImplementation(() => {
      throw new Error("bloqué");
    });
  open();
  press("droite");
  expect(document.querySelector("[data-cue]")?.getAttribute("data-cue")).toBe("bas");
});
