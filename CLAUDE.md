# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

ZIGZAP (dossier/paquet encore nommés `snake_like`) : puzzle arcade où l'on dash jusqu'au premier obstacle (bord, trou, sa propre trace) ; on gagne en remplissant toutes les cases libres. Vite + TypeScript + React 18, plateau en SVG, aucun backend.

Le code et ses noms de domaine restent en français (`placer`, `glisser`, `gagné`, `bloqué`, `haut`/`bas`/`gauche`/`droite`). Tout texte affiché (noms de touches et `aria-label` compris) vient de `src/ui/texts.ts`, en français, anglais et espagnol ; ne pas écrire de texte en dur dans les écrans. Le français y sert de modèle : ajouter un texte oblige (type `Texts`) à le traduire dans les deux autres langues. La langue est celle du téléphone (`src/ui/lang.ts`), lue une fois au lancement ; toute autre langue donne l'anglais. Dans les tests (jsdom), les textes sont donc en anglais : comparer avec `T`, jamais avec un texte en dur.

Vocabulaire (décidé dans LILO-21) : tout est traduit, sauf « dash » et « Perfect », gardés tels quels.

| Code | FR | EN | ES |
|---|---|---|---|
| grille (graine) | Niveau #n | Level #n | Nivel #n |
| `play` | Jouer | Play | Jugar |
| `bloqué` | Bloqué | Stuck | Sin salida |
| `gagné` | Réussi | Clear | Superado |
| `gagné` du premier coup (aucun essai raté avant, aucune annulation) | Perfect | Perfect | Perfect |
| `recommencer` (aussi en touchant le départ) | Recommencer | Restart | Reiniciar |
| nouvelle grille | Niveau suivant | Next level | Siguiente nivel |
| `indice` : résolution auto, bouton et écran | Solution | Solution | Solución |
| tuto 2 seulement : montre le prochain dash | Indice | Hint | Pista |
| facile · normal · difficile (onglets, au menu sous Jouer) | Facile · Normal · Difficile | Easy · Normal · Hard | Fácil · Normal · Difícil |
| Palmarès (`store/palmares.ts`) | Historique | History | Historial |
| niveau rouvert depuis le Palmarès | Revoir | Review | Repasar |

- **Annuler** n'a pas de bouton : on joue la direction inverse du dernier dash (`undoDir()` dans `game.ts`), même une fois bloqué. Ce geste ne peut jamais être un dash, la trace est juste derrière la tête.
- **Solution** (`indice` dans le code, « Indice » à l'écran jusqu'au 23 décembre 2026) rejoue les solutions de `allSolutions()`, la plus courte d'abord, ◀ ▶ (← →) pour les autres à tout moment, même pendant qu'une solution se joue ; proposé après 3 essais (blocage, ou Recommencer après un dash) ; hors Palmarès.
- **Revoir** (`Game` avec `review`) : retour à l'Historique ; un niveau pas encore réussi y devient réussi (ou « Solution vue »), un niveau déjà réussi n'y change pas ; Solution sans attendre 3 essais, les solutions montrées ne comptent pas comme trouvées.
- **Historique** : par difficulté, sans temps ni stats ; une ligne par niveau (`historyOf()` dans `level.ts`) : réussi l'emporte sur solution vue, qui l'emporte sur pas fini. Vide, il propose Jouer.
- **Après une victoire**, partout : « Niveau suivant » (bouton principal) et « Recommencer », et le trajet reste lisible sur la grille : des rebords (`rims()` dans `TileBoard.tsx`) apparaissent avec le repassage en vert et bordent le chemin.
- **Clavier** : Entrée pose le départ ; Espace ne sert qu'à passer au niveau suivant (et à Jouer), jamais à poser le départ.

## Workflow git

- Jamais de commit direct sur `main` : chaque changement passe par une branche et une pull request, une par issue Linear (branche `type/lilo-n-sujet`, ex. `feat/lilo-41-tuto-2` ; titre de PR avec `(LILO-n)`).
- Chaque PR qui change le jeu apporte deux sortes de tests (Definition of Done, LILO-8) :
  - **tests de recette**, que Lilo comprend : le comportement attendu, en une phrase simple dans `RECETTE.md`, et la même phrase jouée dans le vrai jeu par `src/recette.test.tsx` (`comportement("…", …)`). Les deux listes doivent être identiques, dans le même ordre, sinon les tests échouent. La description de la PR recopie les phrases ajoutées ou changées, pour que Lilo les essaie ;
  - **tests du code**, à côté du fichier testé : cas limites et détails techniques. Un bug corrigé vient avec un test qui échoue sans la correction.
- Avant chaque commit : `npm test` et `npm run build` doivent passer.
- Une PR n'est fusionnée (squash) que si la CI est verte (workflow `CI`).

## Commandes

```sh
npm run dev                              # serveur de dev (régénère tokens.css)
npm test                                 # tous les tests Vitest (jsdom)
npx vitest run src/core/game.test.ts     # un fichier
npx vitest run src/recette.test.tsx      # la recette (RECETTE.md)
npx vitest run -t "se bloque"            # un test par nom
npm run build                            # tokens → tsc (strict) → vite build → dist/
npm run tokens                           # design/tokens.json → src/styles/tokens.css
```

Pas de linter configuré : `tsc` en mode strict (`noUnusedLocals`, `noUnusedParameters`) via `npm run build` sert de vérification.

## Architecture

**Décision (23 décembre 2026) : un seul moteur, dans l'app, séparé de la vue.**
- Toute règle du jeu va dans `src/core/`, jamais dans un écran : le même moteur doit servir au site, aux applis (Capacitor) et à tout autre front.
- Pas d'API pour la logique du jeu : un dash n'attend jamais le réseau et le jeu marche hors connexion. Le serveur (Supabase, pas encore en place) est réservé aux données en ligne : comptes, sauvegarde, classement, achats, grilles du défi du jour (téléchargées 7 jours en avance, pour rester jouables hors connexion).
- Les niveaux des mondes sont fixes, les mêmes pour tous, et gardés dans l'app.

**`src/core/` est pur (aucun DOM, aucun React)** et contient toute la logique ; l'UI ne fait qu'afficher l'état et envoyer des actions.

- `slide.ts` : LA règle de glissade, définie une seule fois. Le solveur (`grid.ts`), le reducer (`game.ts`) et `replay()` l'utilisent tous : toute évolution de règle passe par là.
- `grid.ts` : `generate(difficulté, graine)` construit une grille à partir d'une solution (`carve` : glissades aléatoires + trou posé après chaque arrêt), puis la revalide avec `solve()` (DFS avec retour arrière, compte les impasses = mesure de difficulté). Seuils par difficulté dans `DIFFICULTIES`. `solve()` renvoie `solvable: null` si le budget est dépassé : la grille est alors rejetée.
- `game.ts` : reducer `reduce(state, action)` avec phases `placement → jeu → gagné | bloqué`. `moveEnds` stocke la longueur du chemin à la fin de chaque coup (Annuler) ; `dirsOf()` en déduit les directions jouées. Les horodatages (`now`) sont passés dans les actions pour garder le reducer pur.
- `level.ts` : un niveau sur plusieurs essais, `reduceLevel(state, action)` au-dessus de `reduce`. Essais ratés, accès à Indice et son déroulé, Perfect, solutions trouvées. `outcome` et `missOnLeave()` disent quoi enregistrer, l'app l'enregistre (`saveOutcome()`).
- `save.ts` : la partie en cours sous une forme à garder (départ et dashs, rejoués par `reduce` pour reprendre), pour les niveaux et les tutos. Sauvegarde illisible ou injouable = partie neuve. Un champ ajouté à `LevelState` ou `Tuto2State` et utile à la reprise doit y être ajouté.
- `tuto.ts` : grilles des tutos, geste à montrer au tuto 1, essais ratés et Indice du tuto 2 (`reduceTuto2` : Indice montre le prochain dash, sans le jouer). Le tuto 3 est un vrai niveau sur une grille fixe (`levelOf()` + `reduceTuto3`), jamais enregistré. Un essai raté se définit une seule fois, `failsAttempt()` dans `level.ts`.

**Graines reproductibles** : une graine = une grille, identique dans tous les moteurs JS (c'est le numéro affiché et rejoué depuis le Palmarès). Conséquences :
- tout aléatoire dans `core/` passe par `rng(seed)` ; jamais `Math.random`, jamais `rand()` dans un comparateur de `sort` (l'ordre dépendrait du moteur) ;
- modifier l'algorithme de `carve`/`generate` change les grilles déjà enregistrées : le test « une graine donne toujours la même grille » dans `grid.test.ts` le signale volontairement.

**UI (`src/ui/`)** : `App.tsx` gère l'écran courant par simple état (pas de routeur) ; `Game` est remonté via `key` à chaque nouvelle grille. Les animations sont des hooks à minuteries enchaînées depuis des effets React :
- `useSlide` révèle le chemin case par case (traverser la grille prend `--board-run`, voir `stepOf()`), et le retire de la même façon, un peu plus vite, quand un dash est annulé ; une touche pressée pendant une glissade est mise en file et jouée ensuite (dans `Game.tsx`).
- `LiveBoard` : le plateau d'une partie, le même dans les tutos et les niveaux. Il fait courir le personnage (`Adventurer`) vers `ahead`, renvoyé par `useSlide`, sur `TileBoard` (cases qui s'enfoncent). `TileBoard` seul sert au décor du menu et, avec `mini`, aux miniatures de l'Historique (trajet tracé, point sur le départ).
- `useWinSequence` : repassage en vert (`--retrace-step`) → anneau `WinRing` (Web Animations API, `--ring-expand` / `--ring-fade`) → écran de fin.
- `Tuto1`, `Tuto2` puis `Tuto3` (premier lancement seulement, `store/tuto.ts` retient le dernier tuto réussi ; `?tuto=1`, `2` ou `3` à la fin de l'adresse rouvre un tuto à volonté) : `useTuto` et `TutoScreen` portent ce qui leur est commun. Ajouter un personnage = un fichier comme `Adventurer.tsx`, ses couleurs d'illustration restent dedans.
- Les durées sont lues depuis les variables CSS via `cssMs()` ; `prefers-reduced-motion` court-circuite tout.

Dans les tests d'interface, ces minuteries s'avancent pas à pas (`act(() => vi.advanceTimersByTime(40))` en boucle, voir `flush()` dans `game.flow.test.tsx`) : un seul gros `advanceTimersByTime` n'exécute qu'une étape.

**Persistance** : `store/palmares.ts`, clés `localStorage` versionnées (`.../v1`), chaque accès dans un `try/catch` : stockage indisponible = Palmarès vide, le jeu fonctionne. Les solutions différentes trouvées par niveau (`foundSolutions`, compteur « 3 / 12 ») ont leur propre clé ; elles incluent les victoires déjà enregistrées.

**Reprise** : `store/partie.ts` garde la partie en cours (niveau, Revoir ou tuto) après chaque geste, et `App` la rouvre au lancement. Une seule à la fois ; revenir au menu ou à l'Historique l'efface. `?tuto=n` recommence toujours le tuto, sans reprise.

## Design system

`design/tokens.json` est une copie du design system « ZIGZAP » (artifact claude.ai) et la source unique des couleurs, espacements et durées ; `src/styles/tokens.css` est généré (gitignoré). Styler via les variables CSS (`var(--tile-trail)`, etc.), jamais de couleur en dur. Conventions visuelles : écrans crème (`--cream-*`), un seul bouton orange par écran (`--action`) ; case libre sable (`--tile-free`), départ toujours vert (`--tile-success`), chemin en jeu bleu (`--tile-trail`), case bloquée rouge (`--tile-danger`) ; vert et rouge de texte : `--cream-success`, `--cream-danger` ; géométrie du plateau proportionnelle au pas (`boardGeometry()` dans `geometry.ts`).
