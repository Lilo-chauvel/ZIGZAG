import { DIFFICULTY_ORDER, allSolutions, generate, replay, solve } from "./grid";

describe("solve", () => {
  it("reconnaît une grille résoluble", () => {
    expect(solve(["....", "....", "....", "...#"]).solvable).toBe(true);
  });
  it("reconnaît une grille impossible", () => {
    expect(solve([".#.", "###", ".#."]).solvable).toBe(false);
  });
});

describe("allSolutions", () => {
  it("une grille impossible n'a aucune solution", () => {
    expect(allSolutions([".#.", "###", ".#."])).toEqual({ solutions: [], complete: true, minMoves: Infinity });
  });
  it("une ligne de 3 cases : 2 solutions, une depuis chaque bout", () => {
    const { solutions, complete, minMoves } = allSolutions(["..."]);
    expect(solutions).toEqual([
      { start: [0, 0], moves: ["droite"] },
      { start: [0, 2], moves: ["gauche"] },
    ]);
    expect(complete).toBe(true);
    expect(minMoves).toBe(1);
  });
  it("le plafond signale qu'il peut en exister d'autres", () => {
    const r = allSolutions(["....", "....", "....", "...#"], { limit: 2 });
    expect(r.solutions).toHaveLength(2);
    expect(r.complete).toBe(false);
  });

  it.each(DIFFICULTY_ORDER)("%s : solutions valides, distinctes, triées, dont celle du générateur", (difficulty) => {
    for (let seed = 1; seed <= 10; seed++) {
      const g = generate(difficulty, seed);
      const { solutions, complete, minMoves } = allSolutions(g.grid);
      expect(complete).toBe(true);
      for (const sol of solutions) expect(replay(g.grid, sol)).toHaveLength(g.cells);
      const keys = solutions.map((s) => JSON.stringify(s));
      expect(new Set(keys).size).toBe(solutions.length);
      expect(keys).toContain(JSON.stringify(g.solution));
      expect(solutions.map((s) => s.moves.length)).toEqual(solutions.map((s) => s.moves.length).sort((a, b) => a - b));
      expect(minMoves).toBe(solutions[0].moves.length);
    }
  });
});

describe.each(DIFFICULTY_ORDER)("generate(%s)", (difficulty) => {
  const seeds = Array.from({ length: 30 }, (_, i) => i + 1);

  it.each(seeds)("graine %i : la solution remplit toutes les cases", (seed) => {
    const g = generate(difficulty, seed);
    const path = replay(g.grid, g.solution);
    expect(path.length).toBe(g.cells);
    expect(new Set(path.map(String)).size).toBe(g.cells);
  });

  it("même graine, même grille", () => {
    expect(generate(difficulty, 42).grid).toEqual(generate(difficulty, 42).grid);
  });
});

it("une graine donne toujours la même grille (numéros du Palmarès stables)", () => {
  // Si ce test casse, l'algorithme a changé : les grilles déjà au Palmarès ne seraient plus les mêmes.
  expect(generate("facile", 42).grid).toEqual([".....", ".....", ".....", ".....", "....."]);
});
