import { availableDirs, reduce, type GameState } from "./game";
import { newTuto1, tuto1Cue } from "./tuto";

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
