# Tapis-RUN-500
Création de fractionné sur tapis de course

## Installation sur Android

Le dépôt contient une PWA installable déployée sur GitHub Pages : `https://mikyfaz59.github.io/Tapis-RUN-500/`.

Sur la tablette Honor Pad 10, ouvrez cette adresse dans Chrome, puis choisissez **Installer l’application** sur la page ou **⋮ > Installer l’application** dans le menu du navigateur. L’installation nécessite la connexion HTTPS et le navigateur Chrome; l’application pourra ensuite être lancée depuis l’écran d’accueil en plein écran.

Le shell de l’application est mis en cache pour permettre son ouverture hors ligne. Les fonctions Bluetooth nécessitent toutefois une connexion avec les appareils et un navigateur qui les prend en charge.

## Connexion au tapis

Sélectionnez le tapis une première fois avec **Connecter le tapis** et autorisez son accès Bluetooth. Aux démarrages suivants, l'application tente de retrouver ce tapis autorisé et réessaie toutes les 10 secondes jusqu'à la connexion. La sélection manuelle reste disponible. Si l'autorisation a été supprimée, sélectionnez à nouveau le tapis.

La reconnexion automatique nécessite un navigateur compatible avec `Bluetooth.getDevices()` et le stockage local ; sinon, utilisez le bouton de connexion. Les navigateurs peuvent suspendre ou ralentir les tentatives lorsque l'application est en arrière-plan.

Sur l'accueil, la pastille de chaque appareil est verte lorsqu'il est connecté et rouge sinon. Touchez une pastille pour afficher le détail de son état ou d'une erreur.

Dans **Paramètres de séance**, choisissez le thème sombre (par défaut), clair ou automatique selon l'appareil. Le choix est conservé sur cet appareil.

Sur l'accueil, **Plein écran** agrandit l'application dans les navigateurs compatibles ; l'application installée demande déjà ce mode au lancement. Choisissez **Démarrer en auto** pour envoyer au tapis les réglages de vitesse et de pente à chaque étape et une commande d'arrêt en fin de séance. Le pilotage nécessite un tapis connecté acceptant les commandes. Avec **Démarrer en manuel**, réglez et arrêtez le tapis vous-même ; les mesures reçues restent disponibles.

Sans séance sélectionnée, **Démarrer en manuel** lance une **séance libre** sans programme ni durée cible : quatre gros boutons permettent de choisir l'allure de départ (4, 6, 8 ou 10 km/h), puis un compte à rebours visuel de 5 à 0 précède le lancement du tapis connecté acceptant les commandes Bluetooth à l'allure choisie. Si les annonces vocales sont activées, la voix compte de 5 à 1 puis dit « Début de séance ». Le démarrage peut être annulé pendant le choix ou le compte à rebours ; il est également annulé si l'application passe en arrière-plan. Vous pouvez ensuite régler la vitesse et la pente directement sur le tapis. Touchez le bloc vitesse pour ouvrir le choix de vitesse : chaque bouton demande immédiatement au tapis la vitesse indiquée (11, 12, 13, 14, 15 ou 16 km/h) et peut donc aussi le ralentir ; **Annuler** ferme le choix sans envoyer de commande. L'application indique si la commande n'est pas confirmée et affiche les mesures réellement reçues. Vous arrêtez toujours le tapis vous-même. Le graphique se construit à partir des mesures reçues. L'application enregistre le temps, la distance calculée à partir de la vitesse reçue, le dénivelé calculé à partir de la pente reçue et, si connecté, le cardio. En cas d'interruption des mesures, le chronomètre continue et un avertissement signale que la distance ou le dénivelé est incomplet ; l'allure moyenne est masquée si la vitesse a manqué. La séance est enregistrée dans l'historique et peut être exportée en TCX. Cliquez à nouveau sur la séance sélectionnée pour la désélectionner ; un brouillon non enregistré est conservé sur l'appareil.

Si la réponse Bluetooth à une commande de vitesse manque ou qu'une écriture échoue, vérifiez la vitesse sur le tapis : la commande a pu être appliquée malgré l'erreur. L'application demande alors de reconnecter le tapis avant une nouvelle commande. Une commande explicitement refusée peut être tentée à nouveau.

Les durées s'affichent en minutes et secondes, puis en heures, minutes et secondes à partir d'une heure.

Sans tapis connecté, les démarrages auto et manuel affichent une simulation signalée à l'écran. Pour une séance programmée, la vitesse et la pente suivent le programme ; pour une séance libre, la vitesse choisie reste constante sauf si vous la modifiez dans l'écran de choix et la pente est de 0 %. La simulation n'envoie aucune commande, même si le tapis se reconnecte pendant l'aperçu. Elle n'est ni enregistrée dans l'historique ni exportable en TCX.

## Export et import des séances

Dans **Choisir une séance**, **Exporter** télécharge le programme affiché au format XML, y compris les modifications non enregistrées. Le fichier peut être réimporté avec **Importer** ; il conserve le nom de la séance ainsi que les types, noms, durées, vitesses et pentes de ses étapes. Chaque étape doit avoir une durée supérieure à zéro.

## Gérer les séances

Sur l'accueil, choisissez une séance pour voir son profil et la démarrer, ou utilisez **Nouvelle séance** : un échauffement de 5 minutes à 10 km/h, sans pente, est ajouté automatiquement. L'éditeur regroupe le nom, les étapes et les intervalles ; **Modifier** permet de le rouvrir. Enregistrez la séance pour la conserver dans la bibliothèque. **Retour à l’accueil** garde les modifications en cours, mais ne les enregistre pas dans la bibliothèque. Pour renommer une séance sélectionnée, choisissez **Renommer**, modifiez son nom et enregistrez. Deux séances ne peuvent pas porter le même nom. **Supprimer** supprime la séance sélectionnée après confirmation.

Chaque étape possède un type : **Échauffement**, **Effort**, **Récupération** ou **Retour au calme**. Les noms connus des anciennes séances et des fichiers XML sont reconnus automatiquement. Les autres étapes sont indiquées « À classer » : choisissez leur type avant de démarrer et enregistrez la séance pour conserver ce classement.

Pendant la course, la fréquence cardiaque se trace en rouge en temps réel sur le profil de la séance. Son échelle s'adapte aux valeurs enregistrées ; la barre blanche indique la position dans la séance.

Dans l'éditeur, le panneau **Programme** regroupe les étapes et l'ajout d'intervalles. Le bouton de démarrage se trouve sous la visualisation de la séance. Les annonces vocales et la piste virtuelle se règlent dans **Paramètres de séance** ; les annonces sont programmées 10 secondes avant le prochain segment par défaut.

Au démarrage, aucune séance n'est sélectionnée. Un brouillon non enregistré reste disponible via **Reprendre le brouillon** ; il peut aussi être conservé en désélectionnant une séance modifiée. Les modifications du programme doivent être enregistrées pour mettre à jour la séance dans la bibliothèque.

## Historique et bilan des efforts

Chaque séance terminée est enregistrée dans l'historique de cet appareil, sans synchronisation entre appareils. Les performances affichées en fin de séance et dans l'historique concernent uniquement les étapes **Effort** : durée et distance réalisées, allure et vitesse moyennes, fréquence cardiaque moyenne et maximale. La vitesse peut être estimée si le tapis ne transmet pas de mesure ; les valeurs cardiaques absentes sont indiquées par « — ». Le graphique et l'export TCX conservent la séance complète.

Pour supprimer une séance de l'historique, ouvrez son détail puis choisissez **Supprimer de l'historique** et confirmez. Le programme enregistré dans la bibliothèque n'est pas supprimé.

Seule la dernière séance de l'ancienne version peut être récupérée : les types de ses étapes n'ayant pas été enregistrés, son bilan par effort est indisponible. Si l'enregistrement de l'historique échoue, réessayez depuis la synthèse avant de démarrer une autre séance. L'historique est perdu si les données du navigateur sont effacées.

## Versions

La version actuelle est la 2.12. L’export TCX ne contient plus de position GPS par défaut : Garmin Connect conserve ainsi l’altitude calculée par l’application et affiche le bon dénivelé positif ; la case « piste virtuelle », décochée par défaut, fait remplacer l’altitude par celle de la carte (plate) et fausse le dénivelé. La [version 1.16](./index.v1.16.html) reste accessible dans le navigateur ; l’application installée ouvre la version actuelle. Les graphiques cardiaques utilisent une échelle démarrant à 80 bpm et se terminant 20 bpm au-dessus de la fréquence maximale relevée.
