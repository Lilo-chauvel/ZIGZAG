# Recette : ce que le jeu doit faire

Chaque phrase ci-dessous décrit un comportement attendu du jeu, du point de vue du joueur. Chacune est vérifiée automatiquement à chaque pull request : un test joue la scène dans le vrai jeu, avec les mêmes gestes qu'un joueur (`src/recette.test.tsx`).

Une phrase sans test, ou un test sans phrase, fait échouer les tests : cette page dit donc toujours ce qui est vraiment vérifié. Pour changer une règle du jeu, on commence par changer sa phrase ici.

## Jouer un niveau

- Un dash file tout droit jusqu'au premier obstacle : un bord, un trou ou la trace déjà laissée.
- Remplir toutes les cases fait gagner le niveau.
- Tant qu'aucun dash n'est joué, toucher une autre case y déplace le départ ; après un dash, le départ ne bouge plus.
- Quand plus aucun dash n'est possible et qu'il reste des cases, le jeu affiche « Bloqué ».
- Faire le geste inverse annule le dernier dash, même une fois bloqué.
- Toucher la case de départ après un dash recommence le niveau.
- Un doigt qui glisse n'est jamais pris pour un toucher : il ne pose pas le départ et ne recommence pas le niveau.
- Chaque niveau proposé a au moins une solution.
- Le jeu retient la dernière difficulté choisie, même après l'avoir fermé.

## Gagner

- Gagner du premier coup, sans rien annuler, affiche « Perfect ».
- Gagner après un essai raté ou après une annulation affiche « Réussi ».
- Après une victoire, on peut passer à un autre niveau de la même difficulté, ou recommencer le même.

## Voir la solution

- Le bouton « Solution » apparaît après 3 essais ratés, pas avant.
- Pendant que la solution se joue, le joueur ne peut pas la perturber.
- Un niveau terminé par la solution est noté « Solution vue » dans l'Historique, jamais comme réussi.

## Historique

- Un niveau gagné apparaît dans l'Historique.
- Un niveau quitté en cours de partie est noté « Pas fini ».
- Rouvrir un niveau pas fini et le gagner le fait passer en réussi, sans créer une deuxième ligne.
- En quittant un niveau rouvert, on revient à l'Historique, sur la même difficulté.
- Rejouer un niveau déjà gagné ne change rien à l'Historique.

## Reprendre sa partie

- Si l'app se ferme en pleine partie, on retrouve le niveau au même endroit en la rouvrant.
- Revenir au menu termine la partie : en rouvrant l'app, on arrive au menu.

## Tutos

- Au premier lancement, les trois tutos s'enchaînent, puis on arrive au menu.
- Une fois les tutos finis, ils ne reviennent plus au lancement, même si on en rejoue un.
- Les tutos n'ajoutent rien à l'Historique.
- Dans les tutos 2 et 3, une aide est proposée après 3 essais ratés, pas avant.

## Langue

- Le jeu s'affiche en français, en anglais ou en espagnol selon la langue du téléphone, et en anglais pour toute autre langue.

## À essayer à la main

Un test automatique ne sent pas le jeu. Ces points se vérifient sur un téléphone et sur un ordinateur, à la fin de chaque sprint :

1. Les dashs répondent tout de suite au doigt, et l'animation est fluide.
2. Les boutons sont faciles à toucher avec le pouce, et les textes se lisent bien.
3. Rien ne dépasse de l'écran, sur un petit téléphone comme sur un grand.
