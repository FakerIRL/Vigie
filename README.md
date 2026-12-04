# Vigie

Analyse de sécurité pour serveurs FiveM. Vigie lit tes ressources Lua et repère les failles avant les tricheurs. Tout tourne en local : aucun code n'est envoyé en ligne.

## Ce qu'il détecte

- **Événements réseau** : argent, objets, armes ou métiers donnés avec une valeur envoyée par le client sans vérification, récompenses déclenchables en boucle, actions sur un joueur ou une entité choisis par le client.
- **Injections** : commande console, requête SQL ou code (`load`, `os.execute`) construits avec une valeur du client.
- **Événements mal exposés** : événement interne (`esx:playerLoaded`…) déclaré avec `RegisterNetEvent`, événement que personne n'écoute, événement ouvert jamais utilisé.
- **Secrets** : webhooks Discord, jetons et clés présents dans des fichiers téléchargeables par les joueurs.
- **Structure** : erreurs de syntaxe, fichiers déclarés mais absents, dépendances manquantes, fichiers jamais chargés, `source` lu après une attente.

Le moteur suit les valeurs reçues du client dans chaque `RegisterNetEvent` et callback (`lib.callback`, ESX, QBCore). Il reconnaît les vérifications de droit, de distance, de coût et les comparaisons avec l'état du serveur. La syntaxe CfxLua (`+=`, `!=`, hashes entre backticks) est prise en charge.

## Installation

Node.js 20 ou plus récent.

```
git clone https://github.com/FakerIRL/Vigie.git
cd Vigie
npm install
```

## Utilisation

### Application (Windows)

```
npm start
```

Vigie s'ouvre dans une fenêtre d'application (Edge ou Chrome). Choisis le dossier `server-data` ou `resources` : toutes les ressources dedans sont analysées.

- Vue d'ensemble avec un score sur 100, problèmes filtrables, liste des événements, fiche par ressource.
- Pour chaque problème : le code concerné, pourquoi c'est une faille et comment la corriger.
- Ouverture dans VS Code à la bonne ligne, problèmes ignorables, export du rapport en Markdown.
- Surveillance en direct : l'analyse se relance à chaque modification.
- Thème clair, sombre ou automatique.

Raccourcis : `Ctrl+R` relance l'analyse, `Ctrl+F` recherche, `Échap` ferme le détail, flèches haut/bas pour parcourir.

### Ligne de commande

```
node src/cli.js scan <dossier> [--min=critical|high|medium|low|info] [--json]
```

Le code de sortie vaut 1 s'il reste un problème critique ou élevé : pratique avant un déploiement.

## Tests

```
npm test
```

## Limites

C'est une analyse statique : elle indique où regarder, mais ne remplace pas une relecture. Des faux positifs sont possibles quand une vérification est faite dans une autre ressource ; ils peuvent être ignorés depuis l'application. Seul le Lua est analysé en profondeur ; les fichiers JavaScript sont parcourus pour les événements et les secrets.

## Crédits

Police [Inter](https://rsms.me/inter/) de Rasmus Andersson, sous licence [SIL Open Font License 1.1](https://openfontlicense.org).
