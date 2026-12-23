import { cleanup, render, screen } from "@testing-library/react";
import { markTutoDone } from "../store/tuto";
import { langFrom } from "./lang";

it.each([
  ["fr", "fr"],
  ["fr-CA", "fr"],
  ["FR-fr", "fr"],
  ["en-GB", "en"],
  ["es", "es"],
  ["es-419", "es"],
  ["de-DE", "en"], // toute autre langue : anglais
  ["fro", "en"],
  ["", "en"],
  [undefined, "en"],
] as const)("la langue %s ouvre le jeu en %s", (tag, lang) => {
  expect(langFrom(tag)).toBe(lang);
});

describe("au lancement", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    localStorage.clear();
  });

  /** Ouvre le jeu comme sur un téléphone réglé dans ces langues (les textes sont choisis au chargement). */
  async function open(languages: string[]) {
    vi.resetModules();
    vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
    const { App } = await import("./App");
    // Au tout premier lancement, c'est le tuto 1 qui s'ouvre (tuto.test.tsx) : ici, les tutos sont déjà faits.
    markTutoDone(3);
    render(<App />);
  }

  it.each([
    [["fr-FR", "en"], "Jouer"],
    [["en-US"], "Play"],
    [["es-MX", "en"], "Jugar"],
    [["pt-BR", "es"], "Play"], // seule la première langue compte
  ])("%s affiche « %s », sans connexion ni pub", async (languages, play) => {
    await open(languages);
    expect(screen.getByRole("button", { name: new RegExp(play) })).toBeTruthy();
    // Aucun écran avant le menu : seulement Jouer, les trois difficultés et l'Historique.
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    cleanup();
  });
});
