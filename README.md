# Évaluation TP

Appli web hors ligne (PWA) pour évaluer les élèves pendant une rotation de TP tournants, observable par observable, avec les 6 niveaux de CPRO (A, NE, rouge, orange, vert clair, vert foncé).

- **Aucune donnée d'élève dans ce dépôt.** Les noms et les évaluations restent dans le navigateur de l'appareil (localStorage).
- Chaque rotation (TP, observables, élèves) est chargée depuis un fichier JSON importé dans l'appli, conservé hors du dépôt. Plusieurs rotations (classes, CI) peuvent coexister sur l'appareil ; on passe de l'une à l'autre dans l'onglet Séance.
- L'export (bouton *Télécharger l'export*) sert de sauvegarde et de base pour remplir les grilles CPRO.

## Installation sur Android

Ouvrir l'adresse GitHub Pages dans Chrome, menu ⋮ → *Ajouter à l'écran d'accueil* (ou *Installer l'application*). L'appli fonctionne ensuite sans réseau.

## Mise à jour

Après une modification des fichiers, changer la valeur de `CACHE` dans `sw.js` (ex. `evaluation-tp-v1.1`), puis pousser sur GitHub. Le téléphone récupère la nouvelle version à la prochaine ouverture avec réseau.

## Format du fichier de rotation

```json
{
  "format": "evaluation-tp", "version": 1,
  "rotation": "CI5 Mise en service Maintenance", "classe": "TCIEL",
  "eleves": ["NOM Prénom", "..."],
  "tps": [
    {"num": 1, "titre": "…", "grille": "CI5 TP1 …",
     "criteres": [{"id": "C04-1", "competence": "C04", "critere": "intitulé CPRO", "observable": "ce qui est affiché", "se": false}]}
  ]
}
```

`se: true` = critère de savoir-être (affiché en italique).
