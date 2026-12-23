import { TEXTS, type Lang } from "./texts";

const LANGS = Object.keys(TEXTS) as Lang[];

it("suit le vocabulaire décidé (LILO-21)", () => {
  const words = (l: Lang) => [TEXTS[l].play, TEXTS[l].restart, TEXTS[l].hint, TEXTS[l].clear, TEXTS[l].perfect, TEXTS[l].nextLevel];
  expect(words("fr")).toEqual(["Jouer", "Recommencer", "Solution", "Réussi", "Perfect", "Niveau suivant"]);
  expect(words("en")).toEqual(["Play", "Restart", "Solution", "Clear", "Perfect", "Next level"]);
  expect(words("es")).toEqual(["Jugar", "Reiniciar", "Solución", "Superado", "Perfect", "Siguiente nivel"]);
});

it.each(LANGS)("%s : aucun texte vide", (l) => {
  const check = (v: unknown): void => {
    if (typeof v === "string") expect(v.trim()).not.toBe("");
    else if (v && typeof v === "object") Object.values(v).forEach(check);
  };
  check(TEXTS[l]);
});

it("accorde le singulier et le pluriel", () => {
  expect(TEXTS.fr.stuckBody(1)).toContain("1 case.");
  expect(TEXTS.fr.stuckBody(3)).toContain("3 cases.");
  expect(TEXTS.en.clearBody(20, 1, 1)).toBe("20 cells in 1 dash: the minimum!");
  expect(TEXTS.en.dashes(8)).toBe("8 dashes");
  expect(TEXTS.es.missAbandon(1)).toBe("Sin terminar · queda 1 casilla");
});

it("explique le compteur de solutions", () => {
  expect(TEXTS.fr.solutionsExplained(3, 12, true)).toBe("Tu as trouvé 3 façons de remplir cette grille, sur 12.");
  expect(TEXTS.fr.solutionsExplained(1, 500, false)).toBe("Tu as trouvé 1 façon de remplir cette grille, sur plus de 500.");
  expect(TEXTS.fr.solutionsExplained(1, 1, true)).toBe("Il n'y a qu'une façon de remplir cette grille.");
});

it.each([
  ["fr", ["haut", "bas", "gauche", "droite"]],
  ["en", ["up", "down", "left", "right"]],
  ["es", ["arriba", "abajo", "izquierda", "derecha"]],
] as const)("%s : chaque texte qui montre une direction donne la bonne", (l, words) => {
  const { dashTo, undoTo, undoHintTouch, tutoSwipe } = TEXTS[l];
  (["haut", "bas", "gauche", "droite"] as const).forEach((dir, i) => {
    for (const text of [dashTo, undoTo, undoHintTouch, tutoSwipe]) expect(words.filter((w) => new RegExp(`\\b${w}\\b`).test(text(dir)))).toEqual([words[i]]);
  });
});
