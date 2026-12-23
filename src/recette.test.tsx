import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import recette from "../RECETTE.md?raw";
import { DIFFICULTY_ORDER, generate, replay } from "./core/grid";
import { newTuto3 } from "./core/tuto";
import { DIRS, type Cell, type Dir } from "./core/types";
import { saveDifficulty } from "./store/palmares";
import { markTutoDone } from "./store/tuto";
import { App } from "./ui/App";
import { T, TEXTS } from "./ui/texts";

// Tests de recette : chaque phrase de RECETTE.md, jouée dans le vrai jeu avec les gestes d'un joueur.
// Le détail du code est testé ailleurs, à côté de chaque fichier.

const phrases = recette.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
const testées: string[] = [];
/** Un comportement attendu : `phrase` est recopiée telle quelle de RECETTE.md. */
const comportement = (phrase: string, scène: () => void | Promise<void>) => {
  testées.push(phrase);
  it(phrase, scène);
};

/** Temps largement suffisant pour un dash, et pour l'animation de victoire ou d'une solution. */
const UN_DASH = 1200, UNE_FIN = 6000, UNE_SOLUTION = 20_000;
const TOUCHES = { haut: "ArrowUp", bas: "ArrowDown", gauche: "ArrowLeft", droite: "ArrowRight" } as const;

/** Chaque étape d'animation planifie la suivante : on avance pas à pas. */
const attendre = (ms: number) => {
  for (let t = 0; t < ms; t += 40) act(() => void vi.advanceTimersByTime(40));
};
const case_ = (cell: Cell) => document.querySelector(`[data-cell="${cell.join()}"]`)!;
/** Le doigt se pose sur une case puis se lève, `dx` et `dy` pixels plus loin ; le navigateur envoie ensuite un clic sur la case. */
const doigt = (cell: Cell, dx = 0, dy = 0) => {
  const el = case_(cell);
  // jsdom ne connaît pas PointerEvent : un MouseEvent du même nom porte les coordonnées.
  const envoyer = (type: string, clientX: number, clientY: number) => fireEvent(el, new MouseEvent(type, { bubbles: true, clientX, clientY }));
  envoyer("pointerdown", 100, 100);
  envoyer("pointerup", 100 + dx, 100 + dy);
  fireEvent.click(el);
};
const toucher = (cell: Cell) => {
  doigt(cell);
  attendre(80);
};
const dash = (...dirs: Dir[]) =>
  dirs.forEach((d) => {
    fireEvent.keyDown(window, { key: TOUCHES[d] });
    attendre(UN_DASH);
  });
/** Glisse le doigt sans quitter la case où il s'est posé. */
const glisserDepuis = (cell: Cell, dir: Dir) => {
  const [dr, dc] = DIRS[dir];
  doigt(cell, dc * 40, dr * 40);
  attendre(UN_DASH);
};
const bouton = (nom: string) => screen.queryByRole("button", { name: new RegExp(nom) });
const cliquer = (nom: string) => {
  fireEvent.click(bouton(nom)!);
  attendre(80);
};
const voit = (texte: string) => screen.queryAllByText(texte).length > 0;
const auMenu = () => bouton(T.play) !== null;

let fermer = () => {};
const ouvrir = () => void (fermer = render(<App />).unmount);

// Le niveau facile n° 42 est un carré de 5 × 5 sans trou : ses dashs se suivent de tête.
const CASES = 25;
const COIN: Cell = [0, 0];
/** Une spirale depuis le coin en haut à gauche remplit tout. */
const SPIRALE: Dir[] = ["droite", "bas", "gauche", "haut", "droite", "bas", "gauche", "haut", "droite"];
/** Départ et dashs qui finissent bloqués, à 20 cases sur 25. */
const PIÈGE = { départ: [0, 1] as Cell, dashs: ["bas", "droite", "haut", "gauche", "bas", "droite", "haut"] as Dir[] };
const rempli = (n: number) => voit(`${n} / ${CASES}`);

/** Le prochain niveau tiré au sort portera ce numéro. */
const prochainNiveau = (n: number) => vi.spyOn(Math, "random").mockReturnValue((n - 0.5) / 99_999);
/** Ouvre le jeu et lance le niveau facile n° 42 depuis le menu. */
const jouer = () => {
  saveDifficulty("facile");
  prochainNiveau(42);
  ouvrir();
  cliquer(T.play);
  expect(voit(T.level(42))).toBe(true);
};
const gagner = () => {
  toucher(COIN);
  dash(...SPIRALE);
  attendre(UNE_FIN);
};
const raterUnEssai = () => {
  toucher(COIN);
  dash("droite");
  cliquer(T.restart);
};
/** Depuis un niveau : revient au menu, puis ouvre l'Historique. */
const allerALHistorique = () => {
  cliquer(T.menu);
  cliquer(T.history);
};
/** Lignes de l'Historique affiché, sans la date. */
const lignes = () => screen.queryAllByRole("button", { name: new RegExp(T.level(42)) }).map((b) => b.textContent ?? "");
const réussi = expect.stringContaining(T.dashes(SPIRALE.length));

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("jouer un niveau", () => {
  comportement("Un dash file tout droit jusqu'au premier obstacle : un bord, un trou ou la trace déjà laissée.", () => {
    // Grille du tuto 3 : 5 × 5, avec trois trous au milieu de la quatrième ligne.
    markTutoDone(2);
    ouvrir();
    toucher([0, 1]);
    dash("bas");
    expect(voit("3 / 22")).toBe(true); // arrêté par le trou
    dash("droite", "haut");
    expect(voit("8 / 22")).toBe(true); // deux fois jusqu'au bord
    dash("gauche");
    expect(voit("10 / 22")).toBe(true); // arrêté par la trace, juste avant le départ
  });

  comportement("Remplir toutes les cases fait gagner le niveau.", () => {
    jouer();
    toucher(COIN);
    dash(...SPIRALE.slice(0, -1));
    attendre(UNE_FIN);
    expect(bouton(T.nextLevel)).toBeNull(); // il reste une case
    dash(SPIRALE.at(-1)!);
    attendre(UNE_FIN);
    expect(rempli(CASES)).toBe(true);
    expect(bouton(T.nextLevel)).not.toBeNull();
  });

  comportement("Tant qu'aucun dash n'est joué, toucher une autre case y déplace le départ ; après un dash, le départ ne bouge plus.", () => {
    jouer();
    toucher([2, 2]);
    toucher(COIN);
    dash("droite");
    expect(rempli(5)).toBe(true); // toute la première ligne : on est bien parti du coin
    toucher([2, 2]);
    expect(rempli(5)).toBe(true);
    dash("bas");
    expect(rempli(9)).toBe(true);
  });

  comportement("Quand plus aucun dash n'est possible et qu'il reste des cases, le jeu affiche « Bloqué ».", () => {
    jouer();
    toucher(PIÈGE.départ);
    dash(...PIÈGE.dashs.slice(0, -1));
    expect(voit(T.stuck)).toBe(false);
    dash(PIÈGE.dashs.at(-1)!);
    expect(rempli(20)).toBe(true);
    expect(voit(T.stuck)).toBe(true);
  });

  comportement("Faire le geste inverse annule le dernier dash, même une fois bloqué.", () => {
    jouer();
    toucher(PIÈGE.départ);
    dash("bas");
    expect(rempli(5)).toBe(true);
    dash("haut");
    expect(rempli(1)).toBe(true);
    dash(...PIÈGE.dashs);
    expect(voit(T.stuck)).toBe(true);
    dash("bas"); // le dernier dash allait vers le haut
    expect(voit(T.stuck)).toBe(false);
    expect(rempli(18)).toBe(true);
  });

  comportement("Toucher la case de départ après un dash recommence le niveau.", () => {
    jouer();
    toucher([0, 1]);
    dash("bas");
    toucher([0, 1]);
    expect(rempli(0)).toBe(true);
    expect(voit(T.level(42))).toBe(true); // toujours le même niveau
  });

  comportement("Un doigt qui glisse n'est jamais pris pour un toucher : il ne pose pas le départ et ne recommence pas le niveau.", () => {
    jouer();
    glisserDepuis([2, 2], "droite");
    expect(rempli(0)).toBe(true);
    toucher(COIN);
    dash("droite");
    glisserDepuis(COIN, "haut"); // dash impossible : rien ne bouge
    expect(rempli(5)).toBe(true);
    glisserDepuis(COIN, "bas");
    expect(rempli(9)).toBe(true);
  });

  comportement("Chaque niveau proposé a au moins une solution.", () => {
    for (const difficulté of DIFFICULTY_ORDER)
      for (let n = 1; n <= 100; n++) {
        const { grid, solution, cells } = generate(difficulté, n);
        const remplies = new Set(replay(grid, solution).map(String));
        expect(remplies.size, `${difficulté} n° ${n}`).toBe(cells);
      }
  });

  comportement("Le jeu retient la dernière difficulté choisie, même après l'avoir fermé.", () => {
    markTutoDone(3);
    const choisie = () => screen.getByRole("tab", { selected: true }).textContent;
    ouvrir();
    expect(choisie()).toBe(T.difficulties.normal);
    fireEvent.click(screen.getByRole("tab", { name: T.difficulties.difficile }));
    fermer();
    ouvrir();
    expect(choisie()).toBe(T.difficulties.difficile);
  });
});

describe("gagner", () => {
  comportement("Gagner du premier coup, sans rien annuler, affiche « Perfect ».", () => {
    jouer();
    gagner();
    expect(voit(T.perfect)).toBe(true);
  });

  comportement("Gagner après un essai raté ou après une annulation affiche « Réussi ».", () => {
    jouer();
    raterUnEssai();
    gagner();
    expect([voit(T.clear), voit(T.perfect)]).toEqual([true, false]);
    fermer();

    localStorage.clear();
    jouer();
    toucher(COIN);
    dash("droite", "gauche"); // un dash, puis on l'annule
    dash(...SPIRALE);
    attendre(UNE_FIN);
    expect([voit(T.clear), voit(T.perfect)]).toEqual([true, false]);
  });

  comportement("Après une victoire, on peut passer à un autre niveau de la même difficulté, ou recommencer le même.", () => {
    jouer();
    gagner();
    cliquer(T.restart);
    expect(voit(T.level(42))).toBe(true);
    expect(rempli(0)).toBe(true);
    gagner();
    prochainNiveau(7);
    cliquer(T.nextLevel);
    expect(voit(T.level(7))).toBe(true);
    expect(voit(`${T.difficulties.facile} · 5 × 5`)).toBe(true);
  });
});

describe("voir la solution", () => {
  const voirLaSolution = () => {
    jouer();
    for (let i = 0; i < 3; i++) raterUnEssai();
    cliquer(T.hint);
    expect(voit(T.hintPlaying)).toBe(true);
  };

  comportement("Le bouton « Solution » apparaît après 3 essais ratés, pas avant.", () => {
    jouer();
    for (let i = 0; i < 3; i++) {
      expect(bouton(T.hint)).toBeNull();
      raterUnEssai();
    }
    expect(bouton(T.hint)).not.toBeNull();
  });

  comportement("Pendant que la solution se joue, le joueur ne peut pas la perturber.", () => {
    voirLaSolution();
    fireEvent.keyDown(window, { key: "r" });
    toucher([2, 2]);
    fireEvent.keyDown(window, { key: TOUCHES.haut });
    expect(voit(T.hintPlaying)).toBe(true);
    attendre(UNE_SOLUTION);
    expect(screen.getByRole("heading", { name: T.solved })).toBeTruthy();
    expect(rempli(CASES)).toBe(true);
  });

  comportement("Un niveau terminé par la solution est noté « Solution vue » dans l'Historique, jamais comme réussi.", () => {
    voirLaSolution();
    attendre(UNE_SOLUTION);
    cliquer(T.restart);
    gagner(); // refaire la solution qu'on vient de voir ne compte pas
    allerALHistorique();
    expect(lignes()).toEqual([expect.stringContaining(T.missHint)]);
  });
});

describe("Historique", () => {
  comportement("Un niveau gagné apparaît dans l'Historique.", () => {
    jouer();
    gagner();
    allerALHistorique();
    expect(lignes()).toEqual([réussi]);
  });

  const quitterEnCours = () => {
    jouer();
    toucher(COIN);
    dash("droite");
    allerALHistorique();
  };

  comportement("Un niveau quitté en cours de partie est noté « Pas fini ».", () => {
    quitterEnCours();
    expect(lignes()).toEqual([expect.stringContaining(T.missAbandon(CASES - 5))]);
  });

  comportement("Rouvrir un niveau pas fini et le gagner le fait passer en réussi, sans créer une deuxième ligne.", () => {
    quitterEnCours();
    cliquer(T.level(42));
    gagner();
    cliquer(T.history);
    expect(lignes()).toEqual([réussi]);
  });

  comportement("En quittant un niveau rouvert, on revient à l'Historique, sur la même difficulté.", () => {
    quitterEnCours();
    fermer();
    saveDifficulty("difficile"); // le menu est réglé sur une autre difficulté
    ouvrir();
    cliquer(T.history);
    fireEvent.click(screen.getByRole("tab", { name: T.difficulties.facile }));
    cliquer(T.level(42));
    cliquer(T.history);
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe(T.difficulties.facile);
    expect(lignes()).toHaveLength(1);
  });

  comportement("Rejouer un niveau déjà gagné ne change rien à l'Historique.", () => {
    jouer();
    gagner();
    allerALHistorique();
    const avant = lignes();
    cliquer(T.level(42));
    toucher(COIN);
    dash("droite");
    cliquer(T.history); // quitté en cours de partie
    expect(lignes()).toEqual(avant);
  });
});

describe("reprendre sa partie", () => {
  comportement("Si l'app se ferme en pleine partie, on retrouve le niveau au même endroit en la rouvrant.", () => {
    jouer();
    toucher(COIN);
    dash("droite", "bas");
    fermer();
    ouvrir();
    expect(voit(T.level(42))).toBe(true);
    expect(rempli(9)).toBe(true);
    dash(...SPIRALE.slice(2)); // et on peut la finir
    attendre(UNE_FIN);
    expect(voit(T.perfect)).toBe(true);
  });

  comportement("Revenir au menu termine la partie : en rouvrant l'app, on arrive au menu.", () => {
    jouer();
    toucher(COIN);
    dash("droite");
    cliquer(T.menu);
    fermer();
    ouvrir();
    expect(auMenu()).toBe(true);
  });
});

describe("tutos", () => {
  const finirTuto1 = () => (dash("droite", "bas", "gauche", "haut", "droite"), attendre(UNE_FIN));
  const finirTuto2 = () => (dash("haut", "droite", "bas", "gauche", "haut", "droite"), attendre(UNE_FIN));
  const { start, moves } = newTuto3().all.solutions[0];
  const finirTuto3 = () => {
    toucher(start);
    dash(...moves);
    attendre(UNE_FIN);
    cliquer(T.tutoContinue);
  };

  comportement("Au premier lancement, les trois tutos s'enchaînent, puis on arrive au menu.", () => {
    ouvrir();
    expect(auMenu()).toBe(false);
    finirTuto1();
    expect(voit(T.tutoFind)).toBe(true);
    finirTuto2();
    expect(voit(T.tutoPlay)).toBe(true);
    finirTuto3();
    expect(auMenu()).toBe(true);
  });

  comportement("Une fois les tutos finis, ils ne reviennent plus au lancement, même si on en rejoue un.", () => {
    markTutoDone(3);
    window.history.replaceState(null, "", "/?tuto=1");
    ouvrir();
    expect(auMenu()).toBe(false);
    finirTuto1();
    fermer();
    localStorage.removeItem("snake-like/partie/v1"); // sans la partie en cours, qui rouvrirait le tuto 2
    window.history.replaceState(null, "", "/");
    ouvrir();
    expect(auMenu()).toBe(true);
  });

  comportement("Les tutos n'ajoutent rien à l'Historique.", () => {
    ouvrir();
    finirTuto1();
    finirTuto2();
    finirTuto3();
    cliquer(T.history);
    for (const difficulté of DIFFICULTY_ORDER) {
      fireEvent.click(screen.getByRole("tab", { name: T.difficulties[difficulté] }));
      expect(voit(T.empty(difficulté))).toBe(true);
    }
  });

  comportement("Dans les tutos 2 et 3, une aide est proposée après 3 essais ratés, pas avant.", () => {
    markTutoDone(1);
    ouvrir();
    for (let i = 0; i < 3; i++) {
      expect(bouton(T.tutoHint)).toBeNull();
      dash("haut");
      cliquer(T.restart);
    }
    expect(bouton(T.tutoHint)).not.toBeNull();
    finirTuto2();
    for (let i = 0; i < 3; i++) {
      expect(bouton(T.hint)).toBeNull();
      raterUnEssai();
    }
    expect(bouton(T.hint)).not.toBeNull();
  });
});

describe("langue", () => {
  comportement("Le jeu s'affiche en français, en anglais ou en espagnol selon la langue du téléphone, et en anglais pour toute autre langue.", async () => {
    markTutoDone(3);
    for (const [téléphone, langue] of [["fr-FR", "fr"], ["en-US", "en"], ["es-MX", "es"], ["de-DE", "en"]] as const) {
      // La langue est lue une fois, au chargement du jeu : on le recharge.
      vi.resetModules();
      vi.spyOn(navigator, "languages", "get").mockReturnValue([téléphone]);
      const jeu = await import("./ui/App");
      const { unmount } = render(<jeu.App />);
      expect(bouton(TEXTS[langue].play), téléphone).not.toBeNull();
      expect(bouton(TEXTS[langue].history), téléphone).not.toBeNull();
      unmount();
    }
  });
});

it("RECETTE.md et ces tests disent la même chose, phrase pour phrase", () => {
  expect(testées).toEqual(phrases);
});
