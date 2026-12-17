# Khôde

S'entraîner à l'informatique de prépa (ITC) : cours, exercices corrigés par Python, mini-DS notés et problèmes type concours.

**https://slipers.github.io/khode/**

## Ce qu'on y fait

- **Choisir** un ou plusieurs modules parmi 24 : vocabulaire, bases de Python, listes, dictionnaires, tris, récursivité, complexité, gloutons, graphes, binaire, calcul numérique, images, SQL.
- **Avancer dans l'ordre** : cours (qu'on peut sauter), exercices, mini-DS, problème. Dans le cours, on peut modifier et exécuter les exemples, et ajouter ses propres notes.
- **Répondre question par question**, en code, en SQL ou en texte. Aucune autocomplétion : on écrit tout.
- **Demander de l'aide** : sur un exercice de code, le bouton « Aide » envoie Tôpe, la taupe de Khôde, marcher sur ton programme. Il surligne la ligne qui pose problème et y laisse un indice, sans donner la solution (avec une IA).
- **Un exercice sur mesure** : dis à Tôpe sur quoi tu veux t'entraîner (« un exercice sur le max et le min avec une boucle for, sans max ni min »), choisis la section et le niveau, ou écris-le simplement dans la discussion. Python vérifie son corrigé, ses tests et ce qui est interdit ou imposé avant de te le donner (avec une IA).
- **Recommencer quand on veut** : le bouton « Recommencer » d'un exercice efface tes réponses à tout moment ; « Recommencer le module » remet toute la feuille d'exercices à neuf, comme un TD vierge, et peut aussi remettre le niveau à 1. Ton XP et tes meilleurs résultats sont gardés.
- **Contester une correction** : si la correction automatique ou l'IA s'est trompée, « J'ai eu juste » compte la question juste, et « Demander à Tôpe de valider » fait trancher l'IA (sur un exercice comme sur une copie de DS, dont la note est recalculée).
- **Discuter avec Tôpe** : il raconte l'histoire et les pièges de l'informatique et répond aux questions (avec une IA). Ses bulles et les sons se coupent dans les réglages.
- **Progresser** : la difficulté monte quand on réussit, reste ou baisse quand on échoue. XP, niveaux, série de jours et badges.

Python tourne dans le navigateur ([Pyodide](https://pyodide.org)) : le code n'est envoyé nulle part pour être exécuté.

## Le correcteur IA (facultatif)

Les tests automatiques et les corrigés marchent sans IA. Avec une clé, l'IA explique les erreurs, note les réponses rédigées, donne des indices et invente des exercices.

Elle ne relit un code que si on le demande (« Demander à Tôpe de relire »). Dans un DS, elle note les réponses rédigées quand on rend la copie.

Khôde compte les demandes et affiche ce qu'il reste pour la journée, tous appareils confondus. Le nombre est exact chez OpenRouter, qui le publie, et estimé ailleurs. Il ne voit pas ce que la même clé sert à faire hors de Khôde.

Chacun met **sa propre clé gratuite** dans les réglages : Google Gemini (conseillé), Groq, Mistral ou OpenRouter. Elle suit le compte : on la retrouve sur chaque appareil où l'on se connecte. Elle est rangée avec la progression, illisible pour les autres comptes (mais pas pour l'administrateur de la base). Un réglage permet de la garder seulement dans le navigateur.

## Comptes

Un compte est obligatoire : c'est le même que celui de LaTeX Home Edition (Supabase). Pour que la progression suive d'un appareil à l'autre, il faut exécuter **une fois** [`supabase/khode.sql`](supabase/khode.sql) dans le SQL Editor du projet. Sans cela, l'application marche, mais la progression reste dans le navigateur.

## Développer

Pas de compilation : du HTML, du CSS et du JavaScript servis tels quels.

```
npm install
npm start      # http://localhost:8790
npm test       # vérifie tous les corrigés avec le vrai Python
```

En local, `http://localhost:8790/#essai` ouvre un compte fictif, sans serveur. La page d'accueil s'ouvre aussi une fois connecté, à l'adresse `#/accueil`.

| Dossier | Contenu |
| --- | --- |
| `content/` | cours et exercices, en texte ; voir [`FORMAT.md`](content/FORMAT.md) |
| `js/` | l'application ; `harness.py` est le banc de test des réponses |
| `supabase/` | la table et les fonctions de sauvegarde |
| `vendor/` | KaTeX, Supabase et polices, avec leurs licences |

Après une modification, augmenter `VERSION` dans `js/theme.js` pour que les navigateurs rechargent le contenu.
