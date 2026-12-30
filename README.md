# Tapis-RUN-500
Création de fractionné sur tapis de course

## Installation sur Android

Le dépôt contient une PWA installable déployée sur GitHub Pages : `https://mikyfaz59.github.io/Tapis-RUN-500/`.

Sur la tablette Honor Pad 10, ouvrez cette adresse dans Chrome, puis choisissez **Installer l’application** sur la page ou **⋮ > Installer l’application** dans le menu du navigateur. L’installation nécessite la connexion HTTPS et le navigateur Chrome; l’application pourra ensuite être lancée depuis l’écran d’accueil en plein écran.

Le shell de l’application est mis en cache pour permettre son ouverture hors ligne. Les fonctions Bluetooth nécessitent toutefois une connexion avec les appareils et un navigateur qui les prend en charge.

## Export et import des séances

Dans **Choisir une séance**, **Exporter XML** télécharge le programme affiché, y compris les modifications non enregistrées. Le fichier peut être réimporté avec **Importer XML** ; il conserve le nom de la séance et les noms, durées, vitesses et pentes de ses étapes. Chaque étape doit avoir une durée supérieure à zéro.

## Gérer les séances

Au démarrage, aucune séance n'est sélectionnée. Choisissez une séance enregistrée ou utilisez **Nouvelle séance**, puis ajoutez ou modifiez les étapes et enregistrez. Pour renommer une séance sélectionnée, choisissez **Renommer**, modifiez son nom et enregistrez. Deux séances ne peuvent pas porter le même nom. **Supprimer la séance** supprime la séance sélectionnée après confirmation.

Le panneau **Programme** est replié par défaut ; dépliez-le pour modifier les étapes ou ajouter des intervalles. Le bouton de démarrage se trouve sous la visualisation de la séance.

Le dernier programme en cours de modification peut être récupéré avec **Reprendre le dernier programme**. Les modifications du programme doivent être enregistrées pour mettre à jour la séance dans la bibliothèque.

## Export TCX et dénivelé

Par défaut, le fichier TCX ne contient aucune position GPS : Garmin Connect conserve ainsi l'altitude calculée par l'application (pente × distance) et affiche le bon dénivelé positif. La case **piste virtuelle**, décochée par défaut, ajoute une piste de 400 m ; Garmin remplace alors l'altitude par celle de la carte, qui est plate, et le dénivelé affiché est faux.

## Versions

La version actuelle est la 1.17. La [version 1.16](./index.v1.16.html) reste accessible dans le navigateur ; l’application installée ouvre la version actuelle.
