# Écrire du contenu pour Khôde

Un module = un fichier `content/<id>.txt` (l'ordre du parcours est dans `js/contenu.js`).
Les sujets qui mélangent plusieurs modules sont dans `content/sujets.txt`.
Après toute modification : `npm test`. Il vérifie que chaque corrigé passe ses tests.

## Module, cours, fiche

```
%% module: listes
titre: Listes
court: ranger, parcourir, découper
objectif: Ce qu'on sait faire à la fin.
avant: for, fonctions

%% cours
## Titre de section
Du texte avec `code`, **gras**, ==surligné==, $maths$, des listes à puces et des tableaux.

%% fiche
- L'essentiel, en quelques lignes.
```

Blocs du cours :

| Écriture | Effet |
| --- | --- |
| ` ```python ` | code affiché |
| ` ```python run ` | code que l'on peut modifier et exécuter |
| ` ```sql run ` | requête exécutable sur la base d'exemple (`base.sql`) |
| ` ```graphe ` | dessin : `A @ x y` place un sommet, `A - B 3` une arête, `A > B 3` un arc |
| `:::piege Titre` … `:::` | encadré ; aussi `retenir`, `concours`, `plus` (repliable), `exemple` |
| `?? qcm` … `??fin` | mini-question au milieu du cours |

## Exercice

```
%% exo: 2 | Sommes sur une liste | TP
Texte d'introduction.
-- fourni
# code déjà exécuté avant la réponse de l'élève

?? code points=1 interdit=sum
Écris `somme(L)`.
-- depart
def somme(L):
-- solution
def somme(L):
    s = 0
    for x in L:
        s = s + x
    return s
-- tests
somme([1, 2, 3]) == 6
somme([]) == 0
-- indice
Il faut un accumulateur.
-- explication
Affichée avec le corrigé.
```

Le nombre est le niveau, de 1 à 5. `TP` (facultatif) signale un exercice qui vient d'un TP de cours, reformulé.
`!! texte` insère un texte entre deux questions.

| Question | Réponse attendue |
| --- | --- |
| `?? code` | `-- solution` et `-- tests` |
| `?? sql` | `-- solution` ; le résultat est comparé, pas l'écriture |
| `?? sortie` | ce qu'affiche `-- code` (calculé en l'exécutant) |
| `?? qcm` | `- [x]` juste, `- [ ]` faux |
| `?? court` | sous `-- reponse`, une réponse acceptée par ligne, ou `/regex/` |
| `?? texte` | `-- solution`, et `-- criteres` pour l'IA |

`interdit=` et `exige=` prennent des noms de fonctions ou `[:]`, `[::-1]`, `comprehension`, `**`, `recursif`, `for`, `while`.
Dans le code d'une question `sortie`, `§n:2|3|5§` tire une valeur au hasard et `§n§` la réutilise plus loin : l'exercice change quand on le refait.

Tests : `expression == valeur`. Une ligne qui commence par `> ` prépare la suite sans être affichée comme un test.
Aides : `sortie(f, …)`, `proche(a, b)`, `avec(…)`, `leve(…)`, `lit(fichier)`, `affichage()`.

## DS et problèmes

```
%% ds: 45 | DS 1 : les bases | variables, conditions, for
%% probleme: 90 | Le labyrinthe | parcours, tableaux
```

Minutes, titre, modules concernés. Les questions s'écrivent comme dans un exercice, avec `points=`.
Avec `-- base`, un exercice SQL peut avoir ses propres tables.

## Ce que raconte Tôpe

`tope.txt` ne suit pas le format des modules :

```
%% listes
- L'indice, c'est la distance au début.
%% brouillon
- Un triangle d'étoiles. :: for i in range(5):\n    print("*" * i)
```

Une info par ligne. `%% general` sert partout, `%% brouillon` propose un code à essayer (`\n` pour aller à la ligne).
`npm test` exige 4 infos par module et exécute les codes.
