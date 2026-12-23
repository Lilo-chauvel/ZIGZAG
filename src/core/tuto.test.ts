import { availableDirs, reduce, type GameState } from "./game";
import { allSolutions } from "./grid";
import { canHint } from "./level";
import { canHintTuto2, newTuto1, newTuto2, newTuto3, reduceTuto2, reduceTuto3, tuto1Cue, TUTO2_GOAL, type Tuto2State } from "./tuto";
import type { Dir } from "./types";

it("tuto 1 : impossible de se bloquer, quel que soit le chemin", () => {
  const explore = (s: GameState): void => {
    expect(s.phase).not.toBe("bloqué");
    for (const dir of availableDirs(s)) explore(reduce(s, { type: "glisser", dir, now: 0 }));
  };
  explore(newTuto1());
});

it("tuto 1 : suivre le geste montré remplit la grille", () => {
  let s = newTuto1();
  const played = [];
  for (let dir = tuto1Cue(s); dir; dir = tuto1Cue(s)) {
    played.push(dir);
    s = reduce(s, { type: "glisser", dir, now: 0 });
  }
  expect(played).toEqual(["droite", "bas", "gauche", "haut", "droite"]);
  expect(s.phase).toBe("gagné");
});

const play = (s: Tuto2State, ...dirs: Dir[]) => dirs.reduce((s, dir) => reduceTuto2(s, { type: "glisser", dir, now: 0 }), s);
const PATH: Dir[] = ["haut", "droite", "bas", "gauche", "haut", "droite"];
/** Dashs qui finissent bloqués. */
const TRAP: Dir[] = ["bas", "droite", "haut", "gauche"];
const failed = (n: number) => {
  let s = newTuto2();
  for (let i = 0; i < n; i++) s = reduceTuto2(play(s, "haut"), { type: "recommencer" });
  return s;
};

it("tuto 2 : une seule solution depuis le départ, qui finit sur l'arrivée montrée", () => {
  const { grid, path: [start] } = newTuto2().game;
  const { solutions, complete } = allSolutions(grid);
  expect(complete).toBe(true);
  expect(solutions.filter((x) => x.start.join() === start.join()).map((x) => x.moves)).toEqual([PATH]);
  const s = play(newTuto2(), ...PATH);
  expect(s.game.phase).toBe("gagné");
  expect(s.game.path.at(-1)).toEqual(TUTO2_GOAL);
  expect(reduceTuto2(s, { type: "recommencer" })).toBe(s);
});

it("tuto 2 : un blocage compte un essai, Recommencer ensuite ne le compte pas deux fois", () => {
  const stuck = play(newTuto2(), ...TRAP);
  expect(stuck.game.phase).toBe("bloqué");
  expect(stuck.attempts).toBe(1);
  const again = reduceTuto2(stuck, { type: "recommencer" });
  expect(again).toMatchObject({ attempts: 1, game: { phase: "jeu", path: [[1, 1]] } });
  expect(reduceTuto2(again, { type: "recommencer" }).attempts).toBe(1);
});

it("tuto 2 : Indice est refusé avant 3 essais ratés", () => {
  const s = failed(2);
  expect(canHintTuto2(s)).toBe(false);
  expect(reduceTuto2(s, { type: "indice" })).toBe(s);
  expect(canHintTuto2(failed(3))).toBe(true);
});

it("tuto 2 : Indice montre le dash suivant sur le bon chemin, et ramène au départ sinon", () => {
  const hint = (s: Tuto2State) => reduceTuto2(s, { type: "indice" });
  expect(hint(play(failed(3), "haut", "droite"))).toMatchObject({ cue: "bas", game: { moveEnds: [2, 4] } });
  const back = hint(play(failed(3), ...TRAP));
  expect(back).toMatchObject({ cue: "haut", game: { path: [[1, 1]] } });
  // Suivre les gestes montrés, un par un, remplit la grille.
  let s = back;
  while (s.game.phase !== "gagné") s = play(hint(s), hint(s).cue!);
  expect(s.cue).toBeNull();
});

it("tuto 3 : le départ est à poser, et la plupart des cases permettent de gagner", () => {
  const { game, all } = newTuto3();
  expect(game).toMatchObject({ phase: "placement", cells: 22 });
  expect(all.complete).toBe(true);
  expect(new Set(all.solutions.map((x) => x.start.join())).size).toBe(15);
});

it("tuto 3 : Indice joue une solution après 3 essais ratés, puis Recommencer rend la main", () => {
  let s = newTuto3();
  for (let i = 0; i < 3; i++) {
    expect(canHint(s)).toBe(false);
    s = reduceTuto3(s, { type: "placer", cell: [0, 0], now: 0 });
    s = reduceTuto3(s, { type: "glisser", dir: "droite", now: 0 });
    s = reduceTuto3(s, { type: "recommencer" });
  }
  s = reduceTuto3(s, { type: "indice", now: 0 });
  while (s.solving) s = reduceTuto3(s, { type: "dashIndice", now: 0 });
  expect(s).toMatchObject({ assisted: true, game: { phase: "gagné" } });
  expect(reduceTuto3(s, { type: "recommencer" })).toMatchObject({ assisted: false, game: { phase: "placement" } });
});

it("tuto 3 : Recommencer pendant qu'Indice joue ne change rien, la victoire reste celle d'Indice", () => {
  const hinting = reduceTuto3({ ...newTuto3(), attempts: 3 }, { type: "indice", now: 0 });
  expect(hinting.solving).not.toBeNull();
  expect(reduceTuto3(hinting, { type: "recommencer" })).toEqual(hinting);
});
