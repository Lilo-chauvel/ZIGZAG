import { reduce } from "./game";
import { allSolutions, generate } from "./grid";
import { newLevel, reduceLevel, type LevelAction, type LevelState } from "./level";
import { restoreGame, restoreLevel, restoreTuto2, saveGame, saveLevel, saveTuto2 } from "./save";
import { newTuto1, newTuto2, reduceTuto2 } from "./tuto";
import { OPPOSITE } from "./types";

const seed = 42;
const { solution } = generate("normal", seed);
const fresh = () => newLevel("normal", seed);
const run = (s: LevelState, ...actions: LevelAction[]) => actions.reduce(reduceLevel, s);
const place: LevelAction = { type: "placer", cell: solution.start, now: 10 };
const dash = (i: number): LevelAction => ({ type: "glisser", dir: solution.moves[i], now: 20 + i });
const undo = (i: number): LevelAction => ({ type: "glisser", dir: OPPOSITE[solution.moves[i]], now: 50 });
/** Aller-retour par le stockage : du JSON. */
const reopen = (s: LevelState) => restoreLevel(fresh(), JSON.parse(JSON.stringify(saveLevel(s))));

it("reprend un niveau au même endroit : dashs, annulations, essais ratés", () => {
  const s = run(fresh(), place, dash(0), { type: "recommencer" }, place, dash(0), dash(1), undo(1), dash(1), dash(2));
  expect(s.attempts).toBe(1);
  expect(s.game.rewinds).toBe(1);
  expect(reopen(s)).toEqual(s);
});

it("reprend un niveau sans départ, ou avec un départ sans dash", () => {
  expect(reopen(fresh())).toEqual(fresh());
  const placed = run(fresh(), place);
  expect(reopen(placed)).toEqual(placed);
});

it("un niveau gagné reste gagné, sans être enregistré une deuxième fois", () => {
  const won = run(fresh(), place, ...solution.moves.map((_, i) => dash(i)));
  expect(won.outcome?.win).toBeTruthy();
  const back = reopen(won);
  expect(back.game).toEqual(won.game);
  expect(back.findStatus).toBe("new");
  expect(back.outcome).toBeNull();
});

it("une solution qui se jouait continue, et compte toujours comme une aide", () => {
  const hinting = run({ ...fresh(), attempts: 3 }, { type: "indice", now: 5 }, { type: "dashIndice", now: 6 });
  const back = reopen(hinting);
  expect(back).toEqual(hinting);
  expect(back.assisted).toBe(true);
  expect(back.solving).toHaveLength(allSolutions(hinting.game.grid).solutions[0].moves.length - 1);
});

it("une sauvegarde abîmée ou injouable donne une partie neuve", () => {
  const good = saveLevel(run(fresh(), place, dash(0)));
  const bad: unknown[] = [
    undefined,
    null,
    "x",
    {},
    { ...good, attempts: "3" },
    { ...good, solIndex: 9999 },
    { ...good, solving: ["nord"] },
    { ...good, game: { ...good.game, start: [99, 99] } },
    { ...good, game: { ...good.game, start: null } },
    { ...good, game: { ...good.game, dirs: ["nord"] } },
    // Revenir sur ses pas est une annulation, jamais un dash.
    { ...good, game: { ...good.game, dirs: [solution.moves[0], OPPOSITE[solution.moves[0]]] } },
  ];
  for (const saved of bad) expect(restoreLevel(fresh(), saved)).toEqual(fresh());
});

it("reprend les tutos 1 et 2, geste montré compris", () => {
  const one = reduce(newTuto1(), { type: "glisser", dir: "droite", now: 1 });
  expect(restoreGame(newTuto1(), saveGame(one))).toEqual(one);
  expect(restoreGame(newTuto1(), { dirs: 3 })).toEqual(newTuto1());

  const two = reduceTuto2({ ...newTuto2(), attempts: 3 }, { type: "indice" });
  expect(two.cue).not.toBeNull();
  expect(restoreTuto2(newTuto2(), saveTuto2(two))).toEqual(two);
  expect(restoreTuto2(newTuto2(), null)).toEqual(newTuto2());
});
