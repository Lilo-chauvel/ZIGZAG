import { act, fireEvent, render, screen } from "@testing-library/react";
import { availableDirs, dirsOf, newGame, reduce } from "../core/game";
import { centerCell, moveCursor } from "../core/cursor";
import { allSolutions, generate } from "../core/grid";
import { boardGeometry } from "./components/Board";
import { DIRS, OPPOSITE, isOpen, type Difficulty } from "../core/types";
import { ARROWS } from "./components/controls";
import { list, listMisses } from "../store/palmares";
import { Game } from "./screens/Game";
import { Palmares } from "./screens/Palmares";
import { Menu } from "./screens/Menu";
import { T } from "./texts";

const KEYS = { haut: "ArrowUp", bas: "ArrowDown", gauche: "ArrowLeft", droite: "ArrowRight" } as const;
// Chaque étape d'animation planifie la suivante depuis un effet React : on avance pas à pas.
const flush = () => {
  for (let i = 0; i < 150; i++) act(() => vi.advanceTimersByTime(40));
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

/** Clique la case [r, c] : les zones cliquables sont rendues ligne par ligne, cases libres seulement. */
function clickCell(container: HTMLElement, grid: readonly string[], [r, c]: readonly [number, number]) {
  let index = 0;
  for (let i = 0; i < grid.length; i++)
    for (let j = 0; j < grid[0].length; j++) {
      if (!isOpen(grid, i, j)) continue;
      if (i === r && j === c) return fireEvent.click(container.querySelectorAll("svg rect")[index + 1]); // +1 : fond
      index++;
    }
}

it("joue une grille jusqu'à la victoire et la retrouve dans le Palmarès", () => {
  const seed = 42;
  const { grid, solution, cells } = generate("normal", seed);
  const onNewGrid = vi.fn();
  const { container, unmount } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={onNewGrid} />);

  expect(screen.getByText(T.placement)).toBeTruthy();
  clickCell(container, grid, solution.start);
  expect(screen.getByText(T.playing)).toBeTruthy();

  for (const d of solution.moves) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush(); // laisse la glissade s'afficher
  }
  flush(); // repassage vert + anneau
  expect(screen.getByText(T.perfect)).toBeTruthy(); // aucune annulation utilisé
  const all = allSolutions(grid);
  expect(screen.getByText(T.clearBody(cells, solution.moves.length, all.minMoves))).toBeTruthy();
  expect(screen.getByText(T.fraction(1, all.solutions.length, all.complete))).toBeTruthy();
  expect(screen.getByText(T.solutionsExplained(1, all.solutions.length, all.complete))).toBeTruthy();

  const wins = list("normal");
  expect(wins).toHaveLength(1);
  expect(wins[0]).toMatchObject({ seed, moves: solution.moves.length, start: solution.start, dirs: solution.moves });

  fireEvent.keyDown(window, { key: " " });
  expect(onNewGrid).toHaveBeenCalled();
  unmount();

  render(<Palmares initial="normal" onMenu={() => {}} onReplay={() => {}} />);
  expect(screen.getByText(T.level(42))).toBeTruthy();
  expect(screen.getByText(`${T.dashes(solution.moves.length)} · ${T.ofSolutions(1, all.solutions.length, all.complete)}`)).toBeTruthy();
});

it("permet de changer de départ avant le premier dash, sans perdre le Perfect", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  const other = grid.flatMap((row, r) => [...row].map((_, c) => [r, c] as const)).find(([r, c]) => isOpen(grid, r, c) && (r !== solution.start[0] || c !== solution.start[1]))!;

  clickCell(container, grid, other);
  expect(screen.getByText(T.changeStart)).toBeTruthy();
  clickCell(container, grid, solution.start); // on se ravise

  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  flush();
  expect(screen.queryByText(T.changeStart)).toBeNull(); // départ figé après le premier dash
  for (const d of solution.moves.slice(1)) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush();
  }
  flush();
  expect(screen.getByText(T.perfect)).toBeTruthy();
  expect(list("normal")[0]).toMatchObject({ seed, start: solution.start });
});

it("Perfect seulement du premier coup : après un Recommencer, c'est Réussi", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  clickCell(container, grid, solution.start);
  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  flush();
  fireEvent.keyDown(window, { key: "r" }); // essai raté
  clickCell(container, grid, solution.start);
  for (const d of solution.moves) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush();
  }
  flush();
  expect(screen.queryByText(T.perfect)).toBeNull();
  expect(screen.getByText(T.clear)).toBeTruthy();
});

it("Indice rejoue les solutions et la classe comme non réussie", () => {
  // Première graine à plusieurs solutions, pour parcourir ◀ ▶.
  const seed = Array.from({ length: 50 }, (_, i) => i + 1).find((n) => allSolutions(generate("normal", n).grid).solutions.length > 1)!;
  const { grid, solution, cells } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  // Part d'une partie déjà entamée ailleurs que sur la solution.
  const other = grid.flatMap((row, r) => [...row].map((_, c) => [r, c] as const)).find(([r, c]) => isOpen(grid, r, c) && (r !== solution.start[0] || c !== solution.start[1]))!;
  // Indice n'apparaît qu'après 3 essais : ici 3 Recommencer en touchant le départ après un dash.
  for (let i = 0; i < 3; i++) {
    expect(screen.queryByRole("button", { name: new RegExp(T.hint) })).toBeNull();
    clickCell(container, grid, other);
    fireEvent.click(screen.getAllByRole("button", { name: /^Dash / }).find((b) => b.querySelector("kbd:not([class*=keyDisabled])"))!);
    flush();
    clickCell(container, grid, other);
    expect(screen.getByText(T.placement)).toBeTruthy();
  }
  clickCell(container, grid, other);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.hint) }));
  flush();
  flush();
  expect(screen.getByRole("heading", { name: T.solved })).toBeTruthy();
  const all = allSolutions(grid);
  // La plus courte d'abord.
  expect(screen.getByText(T.clearBody(cells, all.minMoves, all.minMoves))).toBeTruthy();
  expect(list("normal")).toHaveLength(0);
  expect(listMisses("normal")).toMatchObject([{ seed, outcome: "solve" }]);

  // ◀ ▶ parcourent toutes les solutions, sans ajouter de Miss.
  expect(screen.getByText(T.fraction(1, all.solutions.length, all.complete))).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: T.nextSolution }));
  flush();
  flush();
  expect(screen.getByText(T.fraction(2, all.solutions.length, all.complete))).toBeTruthy();
  expect(screen.getByText(T.clearBody(cells, all.solutions[1].moves.length, all.minMoves))).toBeTruthy();
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  flush();
  flush();
  expect(screen.getByText(T.fraction(1, all.solutions.length, all.complete))).toBeTruthy();
  expect(listMisses("normal")).toHaveLength(1);
});

it("un niveau abandonné apparaît dans l'historique", () => {
  const seed = 42;
  const { grid, solution, cells } = generate("normal", seed);
  const onMenu = vi.fn();
  const { container, unmount } = render(<Game difficulty="normal" seed={seed} onMenu={onMenu} onNewGrid={() => {}} />);
  clickCell(container, grid, solution.start);
  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  flush();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(onMenu).toHaveBeenCalled();
  unmount();

  const [miss] = listMisses("normal");
  expect(miss).toMatchObject({ seed, outcome: "abandon", dirs: [solution.moves[0]] });
  expect(miss.left).toBeGreaterThan(0);
  expect(miss.left).toBeLessThan(cells);
  render(<Palmares initial="normal" onMenu={() => {}} onReplay={() => {}} />);
  expect(screen.getByText(T.level(seed))).toBeTruthy();
  expect(screen.getByText(T.missAbandon(miss.left))).toBeTruthy();
});

/** Joue des dashs (jamais le geste inverse) jusqu'au blocage ; renvoie les directions jouées. */
function playUntilStuck(difficulty: Difficulty, seed: number) {
  const { grid } = generate(difficulty, seed);
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++) {
      let st = reduce(newGame(grid, difficulty, seed), { type: "placer", cell: [r, c], now: 0 });
      while (st.phase === "jeu") st = reduce(st, { type: "glisser", dir: availableDirs(st)[0], now: 0 });
      if (st.phase === "bloqué" && st.moveEnds.length > 1) return { grid, start: st.path[0], dirs: dirsOf(st), stuck: st };
    }
  throw new Error("aucun blocage trouvé");
}

it("bloqué : le geste inverse du dernier dash l'annule, et la partie reprend", () => {
  const { grid, start, dirs, stuck } = playUntilStuck("facile", 7);
  const { container } = render(<Game difficulty="facile" seed={7} onMenu={() => {}} onNewGrid={() => {}} />);
  clickCell(container, grid, start);
  for (const d of dirs) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush();
  }
  expect(screen.getByText(T.stuck)).toBeTruthy();
  const back = OPPOSITE[dirs.at(-1)!];
  expect(screen.getByText(T.undoHint(ARROWS[back]))).toBeTruthy(); // le geste est expliqué
  fireEvent.keyDown(window, { key: KEYS[back] });
  flush();
  expect(screen.queryByText(T.stuck)).toBeNull();
  expect(screen.getByText(T.playing)).toBeTruthy();
  expect(container.textContent).toContain(`${stuck.moveEnds.at(-2)} / ${stuck.cells}`);
});

it("bloqué : glisser du doigt dans l'autre sens annule aussi", () => {
  const { grid, start, dirs, stuck } = playUntilStuck("facile", 7);
  const { container } = render(<Game difficulty="facile" seed={7} onMenu={() => {}} onNewGrid={() => {}} />);
  clickCell(container, grid, start);
  for (const d of dirs) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush();
  }
  const [dr, dc] = DIRS[OPPOSITE[dirs.at(-1)!]];
  const board = container.querySelector("svg")!;
  // jsdom ne connaît pas PointerEvent : un MouseEvent du même nom porte les coordonnées.
  const pointer = (type: string, x: number, y: number) => fireEvent(board, new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
  pointer("pointerdown", 100, 100);
  pointer("pointerup", 100 + dc * 60, 100 + dr * 60);
  flush();
  expect(screen.queryByText(T.stuck)).toBeNull();
  expect(container.textContent).toContain(`${stuck.moveEnds.at(-2)} / ${stuck.cells}`);
});

it("une touche maintenue enfoncée n'annule pas un dash", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  clickCell(container, grid, solution.start);
  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  flush();
  const before = container.textContent;
  fireEvent.keyDown(window, { key: KEYS[OPPOSITE[solution.moves[0]]], repeat: true });
  flush();
  expect(container.textContent).toBe(before);
});

it("le départ se choisit entièrement au clavier", () => {
  const seed = 42;
  const { grid } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  const target = moveCursor(grid, centerCell(grid), "droite");
  fireEvent.keyDown(window, { key: "ArrowRight" });
  fireEvent.keyDown(window, { key: " " });
  expect(screen.getByText(T.playing)).toBeTruthy();
  // L'anneau du départ est posé sur la case visée.
  const g = boardGeometry(grid);
  const ring = [...container.querySelectorAll("circle")].at(-1)!;
  expect([Number(ring.getAttribute("cx")), Number(ring.getAttribute("cy"))]).toEqual([g.x(target[1]), g.y(target[0])]);
});

it("le menu change de difficulté au clavier et lance la partie", () => {
  const onPlay = vi.fn();
  render(<Menu initial="normal" onPlay={onPlay} onPalmares={() => {}} />);
  fireEvent.keyDown(window, { key: "ArrowRight" });
  fireEvent.keyDown(window, { key: " " });
  expect(onPlay).toHaveBeenCalledWith("difficile");
});

it("la difficulté ne s'affiche que quand « Jouer » est sélectionné", () => {
  const onPalmares = vi.fn();
  render(<Menu initial="facile" onPlay={() => {}} onPalmares={onPalmares} />);
  expect(screen.getByRole("tablist")).toBeTruthy();
  fireEvent.keyDown(window, { key: "ArrowDown" });
  expect(screen.queryByRole("tablist")).toBeNull();
  fireEvent.keyDown(window, { key: "Enter" });
  expect(onPalmares).toHaveBeenCalledWith("facile");
});

it("une touche pressée pendant une glissade est jouée ensuite", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  clickCell(container, grid, solution.start);
  const [m1, m2] = solution.moves;
  fireEvent.keyDown(window, { key: KEYS[m1] });
  fireEvent.keyDown(window, { key: KEYS[m2] }); // pendant la glissade
  flush();
  const expected = [m1, m2].reduce((st, dir) => reduce(st, { type: "glisser", dir, now: 0 }), reduce(newGame(grid, "normal", seed), { type: "placer", cell: solution.start, now: 0 }));
  expect(container.textContent).toContain(`${expected.path.length} / ${expected.cells}`);
});

it("se joue entièrement au doigt : pavé fléché, annulation, Recommencer et Menu cliquables", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const onMenu = vi.fn();
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={onMenu} onNewGrid={() => {}} />);
  clickCell(container, grid, solution.start);
  const after1 = reduce(reduce(newGame(grid, "normal", seed), { type: "placer", cell: solution.start, now: 0 }), { type: "glisser", dir: solution.moves[0], now: 0 });
  fireEvent.click(screen.getByRole("button", { name: T.dashTo(solution.moves[0]) }));
  flush();
  expect(container.textContent).toContain(`${after1.path.length} / ${after1.cells}`);
  fireEvent.click(screen.getByRole("button", { name: T.undoTo(OPPOSITE[solution.moves[0]]) }));
  flush();
  expect(container.textContent).toContain(`1 / ${after1.cells}`);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.restart) }));
  expect(screen.getByText(T.placement)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.menu) }));
  expect(onMenu).toHaveBeenCalled();
});

it("toucher la case de départ après un dash fait un Recommencer", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} onNewGrid={() => {}} />);
  clickCell(container, grid, solution.start);
  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  flush();
  expect(screen.getByText(T.playing)).toBeTruthy();
  clickCell(container, grid, solution.start);
  expect(screen.getByText(T.placement)).toBeTruthy();
});

it("mode revoir : pas de « Niveau suivant », rien d'ajouté à l'historique, retour à l'historique", () => {
  const seed = 42;
  const { grid, solution } = generate("normal", seed);
  const onBack = vi.fn();
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={onBack} />);
  expect(screen.getByText(new RegExp(T.review))).toBeTruthy();
  clickCell(container, grid, solution.start);
  for (const d of solution.moves) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush();
  }
  flush();
  expect(screen.getByText(T.perfect)).toBeTruthy();
  expect(screen.queryByRole("button", { name: new RegExp(T.nextLevel) })).toBeNull();
  expect(list("normal")).toHaveLength(0);
  fireEvent.keyDown(window, { key: " " }); // Espace = nouvel essai sur le même niveau
  expect(screen.getByText(T.placement)).toBeTruthy();
  clickCell(container, grid, solution.start);
  fireEvent.keyDown(window, { key: KEYS[solution.moves[0]] });
  flush();
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.history) }));
  expect(onBack).toHaveBeenCalled();
  expect(listMisses("normal")).toHaveLength(0);
});

it("mode revoir : compteur de solutions trouvées, NOUVELLE ! puis DÉJÀ TROUVÉE", () => {
  // Graine à plusieurs solutions : on en joue deux différentes.
  const seed = Array.from({ length: 50 }, (_, i) => i + 1).find((n) => allSolutions(generate("normal", n).grid).solutions.length > 1)!;
  const { grid } = generate("normal", seed);
  const all = allSolutions(grid);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} />);
  const playSolution = (i: number) => {
    clickCell(container, grid, all.solutions[i].start);
    for (const d of all.solutions[i].moves) {
      fireEvent.keyDown(window, { key: KEYS[d] });
      flush();
    }
    flush();
  };
  const counter = (n: number) => screen.getAllByText(T.fraction(n, all.solutions.length, all.complete));
  expect(counter(0)).toHaveLength(1); // en haut
  playSolution(0);
  expect(screen.getByText(T.newFind)).toBeTruthy();
  expect(counter(1)).toHaveLength(2); // en haut et sur l'écran de fin
  fireEvent.keyDown(window, { key: "r" });
  playSolution(0);
  expect(screen.getByText(T.alreadyFound)).toBeTruthy();
  fireEvent.keyDown(window, { key: "r" });
  playSolution(1);
  expect(screen.getByText(T.newFind)).toBeTruthy();
  expect(counter(2)).toHaveLength(2);
  expect(list("normal")).toHaveLength(0); // le mode revoir n'ajoute pas de ligne à l'historique
});

it("mode revoir : Indice tout de suite, et rejouer une solution montrée ne compte pas", () => {
  const seed = 42;
  const { grid } = generate("normal", seed);
  const all = allSolutions(grid);
  const { container } = render(<Game difficulty="normal" seed={seed} onMenu={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.hint) })); // sans 3 essais
  flush();
  flush();
  expect(screen.getByRole("heading", { name: T.solved })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: new RegExp(T.restart) })); // la main revient au joueur
  const sol = all.solutions[0];
  clickCell(container, grid, sol.start);
  for (const d of sol.moves) {
    fireEvent.keyDown(window, { key: KEYS[d] });
    flush();
  }
  flush();
  expect(screen.getByText(T.clear)).toBeTruthy(); // pas Perfect après avoir vu la solution
  expect(screen.getByText(T.seenWithHint)).toBeTruthy();
  expect(screen.getAllByText(T.fraction(0, all.solutions.length, all.complete)).length).toBeGreaterThan(0);
});
