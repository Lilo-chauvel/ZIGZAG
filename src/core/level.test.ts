import { availableDirs } from "./game";
import { HINT_AFTER, canHint, historyOf, isPerfect, missOnLeave, newLevel, reduceLevel, solutionKey, type LevelAction, type LevelState } from "./level";
import type { Solution } from "./grid";
import { OPPOSITE, isOpen, type Cell } from "./types";

const now = 7;
const run = (s: LevelState, ...actions: LevelAction[]) => actions.reduce(reduceLevel, s);
const placer = (cell: Cell): LevelAction => ({ type: "placer", cell, now });
const recommencer: LevelAction = { type: "recommencer" };
const solutionActions = ({ start, moves }: Solution): LevelAction[] => [placer(start), ...moves.map((dir) => ({ type: "glisser" as const, dir, now }))];

/** Niveau « normal » à plusieurs solutions. */
const seed = Array.from({ length: 50 }, (_, i) => i + 1).find((n) => newLevel("normal", n).all.solutions.length > 1)!;
const level = (opts?: Parameters<typeof newLevel>[2]) => newLevel("normal", seed, opts);
const win = (s: LevelState, i = 0) => run(s, ...solutionActions(s.all.solutions[i]));

/** Un essai raté : un dash, puis Recommencer. */
const fail = (s: LevelState) => run(s, ...solutionActions(s.all.solutions[0]).slice(0, 2), recommencer);
const failed = (s: LevelState, n = HINT_AFTER) => Array.from({ length: n }).reduce<LevelState>(fail, s);

/** Laisse Indice jouer jusqu'à rendre la main. */
const finishHint = (s: LevelState) => {
  while (s.solving) s = reduceLevel(s, { type: "dashIndice", now });
  return s;
};

/** Joue des dashs au hasard des cases jusqu'à un blocage. */
function stick(s: LevelState): LevelState {
  const { grid } = s.game;
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[0].length; c++) {
      if (!isOpen(grid, r, c)) continue;
      let t = reduceLevel(s, placer([r, c]));
      while (t.game.phase === "jeu") t = reduceLevel(t, { type: "glisser", dir: availableDirs(t.game)[0], now });
      if (t.game.phase === "bloqué" && t.game.moveEnds.length > 1) return t;
    }
  throw new Error("aucun blocage trouvé");
}

describe("essais ratés et accès à Indice", () => {
  it("un Recommencer compte seulement après un dash", () => {
    const s = level();
    expect(run(s, placer(s.all.solutions[0].start), recommencer).attempts).toBe(0);
    expect(fail(s).attempts).toBe(1);
  });

  it("un blocage compte une fois, même suivi d'un Recommencer", () => {
    const stuck = stick(level());
    expect(stuck.attempts).toBe(1);
    expect(reduceLevel(stuck, recommencer).attempts).toBe(1);
  });

  it("annuler un blocage puis se bloquer à nouveau compte un deuxième essai", () => {
    const stuck = stick(level());
    const s = reduceLevel(stuck, { type: "annuler" });
    expect(s.attempts).toBe(1);
    expect(stick(reduceLevel(s, recommencer)).attempts).toBe(3); // le Recommencer en jeu, puis le blocage
  });

  it("Indice est proposé après 3 essais ratés, tout de suite en mode revoir", () => {
    expect(canHint(failed(level(), 2))).toBe(false);
    expect(canHint(failed(level(), 3))).toBe(true);
    expect(canHint(level({ review: true }))).toBe(true);
    const s = failed(level(), 2);
    expect(reduceLevel(s, { type: "indice", now })).toBe(s);
  });
});

describe("Perfect", () => {
  it("du premier coup seulement", () => {
    expect(isPerfect(win(level()))).toBe(true);
    expect(isPerfect(win(fail(level())))).toBe(false);
  });

  it("pas après une annulation", () => {
    const s = level();
    const [place, first, ...rest] = solutionActions(s.all.solutions[0]);
    const undone = run(s, place, first, { type: "glisser", dir: OPPOSITE[s.all.solutions[0].moves[0]], now }, first, ...rest);
    expect(undone.game.phase).toBe("gagné");
    expect(isPerfect(undone)).toBe(false);
  });

  it("pas après avoir vu une solution en mode revoir", () => {
    const seen = finishHint(reduceLevel(level({ review: true }), { type: "indice", now }));
    expect(isPerfect(win(reduceLevel(seen, recommencer), 1))).toBe(false);
  });
});

describe("Indice", () => {
  const hinted = () => reduceLevel(failed(level()), { type: "indice", now });

  it("joue la solution la plus courte sans que le joueur puisse agir", () => {
    const s = hinted();
    expect(s.game.path).toEqual([s.all.solutions[0].start]);
    for (const a of [recommencer, placer([0, 0]), { type: "glisser", dir: "haut", now }, { type: "indice", now }] as LevelAction[]) expect(reduceLevel(s, a)).toBe(s);
    const end = finishHint(s);
    expect(end.game.phase).toBe("gagné");
    expect(end.game.moveEnds).toHaveLength(s.all.minMoves);
    expect(end.attempts).toBe(HINT_AFTER); // Indice ne compte pas comme un essai
  });

  it("passe d'une solution à l'autre, en boucle, et note le niveau une seule fois", () => {
    const first = finishHint(hinted());
    expect(first.outcome?.miss).toMatchObject({ difficulty: "normal", seed, outcome: "solve", left: 0, date: now });
    const n = first.all.solutions.length;
    const previous = finishHint(reduceLevel(first, { type: "indice", delta: -1, now }));
    expect(previous.solIndex).toBe(n - 1);
    expect(finishHint(reduceLevel(previous, { type: "indice", delta: 1, now })).solIndex).toBe(0);
    expect(previous.outcome).toBe(first.outcome); // rien de nouveau à enregistrer
  });

  it("passe à une autre solution sans attendre la fin de la première", () => {
    const s = reduceLevel(reduceLevel(hinted(), { type: "dashIndice", now }), { type: "indice", delta: 1, now });
    expect(s).toMatchObject({ solIndex: 1, solving: s.all.solutions[1].moves, outcome: null });
    expect(s.game.path).toEqual([s.all.solutions[1].start]);
    expect(finishHint(s).outcome?.miss?.outcome).toBe("solve");
  });

  it("n'est plus proposé après une vraie réussite", () => {
    const s = win(failed(level()));
    expect(reduceLevel(s, { type: "indice", now })).toBe(s);
  });

  it("hors mode revoir, gagner après Indice ne compte pas comme une réussite", () => {
    const seen = finishHint(hinted());
    const s = win(reduceLevel(seen, recommencer));
    expect(s.assisted).toBe(true);
    expect(s.outcome).toBe(seen.outcome);
    expect(s.found).toEqual([]);
  });
});

describe("ce qui est enregistré", () => {
  it("une victoire, avec sa solution si elle est nouvelle", () => {
    const s = win(level());
    const { start, moves } = s.all.solutions[0];
    expect(s.outcome).toEqual({ solution: { start, moves }, win: { difficulty: "normal", seed, moves: moves.length, date: now, start, dirs: moves } });
    expect(s.findStatus).toBe("new");

    const again = win(reduceLevel(s, recommencer));
    expect(again.findStatus).toBe("already");
    expect(again.outcome).toEqual({ win: s.outcome!.win });
    expect(again.outcome).not.toBe(s.outcome); // l'app sait qu'il y a une nouvelle victoire
    expect(again.found).toHaveLength(1);
  });

  it("reconnaît les solutions déjà sauvegardées", () => {
    const { start, moves } = level().all.solutions[0];
    expect(win(level({ found: [solutionKey(start, moves)] })).findStatus).toBe("already");
  });

  it("mode revoir : une première réussite entre dans l'historique, les suivantes non", () => {
    const s = win(level({ review: true }));
    expect(s.outcome).toMatchObject({ solution: s.all.solutions[0], win: { seed, date: now } });
    expect(win(reduceLevel(s, recommencer)).outcome).toEqual({});
    expect(win(level({ review: true, alreadyWon: true })).outcome).toEqual({ solution: s.all.solutions[0] });
  });

  it("mode revoir : une solution montrée par Indice ne compte pas comme trouvée", () => {
    const hint = (alreadyWon: boolean) => finishHint(reduceLevel(level({ review: true, alreadyWon }), { type: "indice", now }));
    expect(hint(true).outcome).toBeNull();
    const seen = hint(false);
    expect(seen.outcome?.miss?.outcome).toBe("solve");
    const replayed = win(reduceLevel(seen, recommencer));
    expect(replayed).toMatchObject({ assisted: false, findStatus: "seen", found: [] });
    expect(replayed.outcome).toBe(seen.outcome); // rien de nouveau à enregistrer
  });

  it("l'historique a une ligne par niveau : réussi, sinon vu avec Indice, sinon pas fini", () => {
    const w = (seed: number, date: number) => ({ difficulty: "facile" as const, seed, moves: 5, date });
    const m = (seed: number, date: number, outcome: "abandon" | "solve") => ({ difficulty: "facile" as const, seed, outcome, left: 0, date });
    const rows = historyOf([w(1, 10), w(1, 20)], [m(1, 90, "abandon"), m(2, 30, "solve"), m(2, 80, "abandon"), m(3, 40, "abandon")]);
    expect(rows).toEqual([{ kind: "miss", miss: m(3, 40, "abandon") }, { kind: "miss", miss: m(2, 30, "solve") }, { kind: "win", win: w(1, 20) }]);
  });

  it("quitter en cours de partie : abandon, ou résolu si Indice jouait", () => {
    const s = level();
    expect(missOnLeave(s, now)).toBeNull(); // rien de joué
    const started = run(s, ...solutionActions(s.all.solutions[0]).slice(0, 2));
    expect(missOnLeave(started, 9)).toMatchObject({ outcome: "abandon", left: started.game.cells - started.game.path.length, date: 9 });
    const hinted = reduceLevel(failed(level()), { type: "indice", now });
    expect(missOnLeave(hinted, now)?.outcome).toBe("solve");
  });

  it("quitter après une victoire, après Indice ou en mode revoir : rien à noter", () => {
    expect(missOnLeave(win(level()), now)).toBeNull();
    const seen = finishHint(reduceLevel(failed(level()), { type: "indice", now }));
    expect(missOnLeave(run(seen, recommencer, placer(seen.all.solutions[0].start)), now)).toBeNull();
    expect(missOnLeave(run(level({ review: true }), placer(seen.all.solutions[0].start)), now)).toBeNull();
  });
});
