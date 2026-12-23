# ZIGZAP

Puzzle arcade : choisis ton départ, puis dash tout droit jusqu'au premier obstacle (bord, bloc ou ta propre trace). Remplis toute la grille pour réussir, du premier coup et sans annuler pour un Perfect.

## Lancer

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # générateur, règles, Palmarès, parcours d'une partie
npm run build    # site statique dans dist/
```

## Commandes

| Touche | Action |
|---|---|
| Flèches, ZQSD, WASD (ou souris) | choisir le départ, puis Entrée pour le poser |
| Clic ou toucher sur une autre case | déplacer le départ, tant qu'aucun dash n'est joué |
| Flèches, ZQSD, WASD (ou glisser du doigt) | dash |
| Direction inverse du dernier dash (ou glisser dans l'autre sens) | annuler ce dash |
| R | Recommencer |
| Espace | Niveau suivant (bloqué ou fin de partie) · Jouer (menu, Historique vide) ; ne pose jamais le départ |
| Échap | menu |
| ← → | pendant et après une solution montrée : solution précédente / suivante |
| H | Solution en jeu (après 3 essais) · Historique (depuis le menu) ; ↑↓ + Entrée pour rejouer un niveau |

## Comportements attendus

[RECETTE.md](RECETTE.md) décrit en phrases simples ce que le jeu doit faire ; chaque phrase est vérifiée par un test automatique.

## Langue

Le jeu s'affiche en français, en anglais ou en espagnol selon la langue du téléphone ou du navigateur ; toute autre langue donne l'anglais.

## Organisation

- `src/core/` : règles du jeu en TypeScript pur, sans affichage.
  - `slide.ts` : la règle de glissade, définie une seule fois.
  - `grid.ts` : génération de grilles résolubles et solveur.
  - `game.ts` : état d'une partie (placement, jeu, gagné, bloqué).
- `src/store/palmares.ts` : niveaux joués et solutions trouvées, dans `localStorage`.
- `src/store/partie.ts` : la partie en cours, gardée à chaque geste et reprise au lancement.
- `src/ui/` : écrans React (Menu, Jeu, Palmarès), plateau en SVG, animations.
- `design/tokens.json` : couleurs, espacements et durées du design system ; `npm run tokens` génère `src/styles/tokens.css`.

## Grilles toujours résolubles

1. Le générateur trace d'abord une solution par glissades aléatoires, et pose un trou juste après chaque arrêt. Les cases jamais traversées deviennent des trous.
2. Un solveur indépendant (recherche exhaustive avec retour arrière) vérifie qu'une solution existe et compte les impasses, qui mesurent la difficulté.

Une graine donne toujours la même grille, dans tous les navigateurs : c'est le numéro affiché (« Niveau #4821 ») qui permet de la rejouer depuis le Palmarès.
