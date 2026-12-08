# TuneIn

Les radios TuneIn dans Gladys : parcourez et recherchez le catalogue public, choisissez une station et récupérez l'adresse de son flux pour vos scènes. Le service est en ligne (cloud), sans compte.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **TuneIn** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Aucun compte n'est nécessaire. Dans l'onglet **Configuration**, vous pouvez lister vos **stations favorites** par leur identifiant TuneIn (la partie `sNNNN` de l'adresse de la page de la station, par exemple `s24896`), séparés par des virgules. Le bouton **Tester la connexion TuneIn** vérifie que TuneIn répond.

## Utilisation

Ajoutez le lecteur **TuneIn** à Gladys depuis les appareils découverts. Dans son panneau musique, parcourez le catalogue (vos favorites d'abord), recherchez une station et sélectionnez-la : le lecteur affiche son nom, son slogan et son logo. Écrire l'état de lecture lance la dernière station (ou votre première favorite) ou efface la sélection. TuneIn ne fournit que le flux : pour l'entendre, envoyez l'adresse du flux à une enceinte dans une scène. Le lecteur est vérifié chaque minute.

## Scènes et tableaux de bord

- **Déclencheur « Station indisponible »** : la station sélectionnée ne répond plus. Variables : `station_id`, `station_name`.
- **Action « Choisir une radio »** : prend un identifiant de station (`s24896`) ou un nom à rechercher ; renvoie `playing`, `station_id`, `station_name` et `stream_url`.
- **Action « Désélectionner la station »** : renvoie `stopped`.
- **Widget « Radio TuneIn »** : la station sélectionnée et des boutons pour vos quatre premières favorites, plus un bouton d'arrêt.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-tunein/issues).
