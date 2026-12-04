export const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];

export const SEVERITY_WEIGHT = { critical: 25, high: 10, medium: 4, low: 1, info: 0 };

export const CATEGORIES = {
  security: 'Sécurité',
  events: 'Événements',
  secrets: 'Secrets',
  structure: 'Structure',
  bugs: 'Bugs',
};

export const RULES = {
  'value-tainted-open': {
    category: 'security',
    title: 'Valeur choisie par le client, sans aucune vérification',
    why: "Un tricheur peut déclencher cet événement avec un exécuteur Lua et choisir lui-même la valeur passée ici (montant, objet, métier…). Rien ne vérifie qui appelle ni ce qui est demandé.",
    fix: "Calcule la valeur côté serveur (prix, récompense, métier) au lieu de la recevoir du client, et vérifie le droit du joueur (métier, distance, permission) avant d'agir.",
  },
  'value-tainted-bounded': {
    category: 'security',
    title: 'Valeur du client bornée, mais aucune vérification de droit',
    why: "Les bornes limitent le montant, mais n'importe quel joueur peut appeler l'événement en boucle et cumuler le maximum autorisé à chaque fois.",
    fix: "Ajoute une vérification de droit avant l'action : métier, distance d'un point, objet consommé, ou délai entre deux appels.",
  },
  'value-fixed-open': {
    category: 'security',
    title: 'Récompense donnée sans condition',
    why: "La valeur est fixe, mais rien n'empêche un tricheur de déclencher l'événement des milliers de fois pour cumuler la récompense.",
    fix: "Conditionne la récompense à un état vérifiable côté serveur : mission en cours, distance, objet retiré, délai minimum entre deux appels.",
  },
  'value-tainted-authed': {
    category: 'security',
    title: 'Valeur du client acceptée telle quelle après vérification du droit',
    why: "Le droit du joueur est vérifié, mais la valeur reçue n'a aucune borne : un joueur autorisé (ou un compte compromis) peut envoyer un montant démesuré.",
    fix: "Borne la valeur (minimum, maximum, type) ou calcule-la côté serveur.",
  },
  'target-open': {
    category: 'security',
    title: 'Action sur un joueur choisi par le client',
    why: "L'identifiant du joueur visé vient du client et aucun droit n'est vérifié : un tricheur peut viser n'importe qui sur le serveur (retrait, expulsion, téléportation…).",
    fix: "Vérifie que l'appelant a le droit d'agir sur ce joueur (permission, métier, distance entre les deux joueurs).",
  },
  'entity-open': {
    category: 'security',
    title: "Action sur une entité choisie par le client",
    why: "Le client fournit l'entité (identifiant réseau) et le serveur agit dessus sans contrôle : un tricheur peut supprimer ou déplacer n'importe quel véhicule ou objet.",
    fix: "Vérifie que l'entité appartient au joueur ou qu'elle est proche de lui, et qu'il a le droit d'agir dessus.",
  },
  'code-exec': {
    category: 'security',
    title: 'Exécution de code fourni par le client',
    why: "Une valeur reçue du client finit dans load, os.execute ou io : c'est une prise de contrôle totale du serveur.",
    fix: "Ne passe jamais une valeur du client à une fonction qui exécute du code ou touche aux fichiers. Supprime cette logique.",
  },
  'command-tainted': {
    category: 'security',
    title: 'Commande console construite avec une valeur du client',
    why: "ExecuteCommand reçoit une valeur venant du client : il peut injecter n'importe quelle commande serveur (add_principal, stop, quit…).",
    fix: "N'accepte qu'une liste fixe de valeurs autorisées, ou passe par une fonction du framework plutôt que par la console.",
  },
  'command-open': {
    category: 'security',
    title: 'Commande console déclenchable par n’importe quel joueur',
    why: "Cet événement lance une commande serveur sans vérifier qui l'appelle.",
    fix: "Vérifie la permission de l'appelant avant ExecuteCommand.",
  },
  'sql-injection': {
    category: 'security',
    title: 'Requête SQL construite avec une valeur du client',
    why: "La requête est assemblée par concaténation avec une donnée du client : injection SQL possible (lecture ou modification de toute la base).",
    fix: "Utilise les paramètres de oxmysql : MySQL.query('... WHERE id = ?', { valeur }).",
  },
  'broadcast-open': {
    category: 'security',
    title: 'Données du client relayées à tous les joueurs',
    why: "Le serveur renvoie à tous les joueurs une donnée choisie par le client, sans contrôle : spam, faux messages, ou chaîne trop longue qui fait ramer les autres.",
    fix: "Vérifie le droit d'envoyer, limite la taille et le contenu, et ajoute un délai entre deux envois.",
  },
  'internal-event-net': {
    category: 'events',
    title: 'Événement interne du framework exposé au réseau',
    why: "Cet événement ne doit être déclenché que par le serveur. Déclaré avec RegisterNetEvent, un client peut le rejouer à volonté (kit de départ infini, changement de métier…).",
    fix: "Remplace RegisterNetEvent par AddEventHandler pour cet événement côté serveur.",
  },
  'server-only-event-net': {
    category: 'events',
    title: 'Événement déclenché par le serveur mais ouvert au réseau',
    why: "Seul le serveur déclenche cet événement (TriggerEvent), mais il est enregistré avec RegisterNetEvent : un client peut aussi le déclencher.",
    fix: "Enregistre-le avec AddEventHandler seulement, sans RegisterNetEvent.",
  },
  'net-event-unused': {
    category: 'events',
    title: 'Événement réseau jamais déclenché',
    why: "Aucun script analysé ne déclenche cet événement, mais il reste ouvert aux clients : c'est de la surface d'attaque inutile.",
    fix: "Supprime le gestionnaire s'il n'est plus utilisé.",
  },
  'client-event-orphan': {
    category: 'events',
    title: "Événement envoyé au serveur que personne n'écoute",
    why: "Le client déclenche cet événement serveur, mais aucune ressource analysée ne l'enregistre. Souvent un renommage oublié.",
    fix: "Vérifie le nom de l'événement des deux côtés.",
  },
  'source-after-wait': {
    category: 'bugs',
    title: 'source utilisé après une attente',
    why: "Dans un événement réseau, source n'est fiable qu'avant la première attente (Wait, await…). Après, il peut désigner un autre joueur ou valoir nil.",
    fix: "Copie source dans une variable locale au tout début du gestionnaire : local src = source.",
  },
  'secret-client': {
    category: 'secrets',
    title: 'Secret téléchargeable par les joueurs',
    why: "Ce fichier est envoyé aux clients : n'importe quel joueur peut lire ce webhook ou cette clé, puis l'utiliser (spam du salon Discord, accès à l'API…).",
    fix: "Déplace le secret côté serveur, idéalement dans une convar (set dans server.cfg, lu avec GetConvar), puis régénère-le.",
  },
  'secret-server': {
    category: 'secrets',
    title: 'Secret écrit en dur dans le code serveur',
    why: "Le secret n'est pas exposé aux joueurs, mais il part dans le dépôt git et chez quiconque reçoit la ressource.",
    fix: "Range-le dans une convar (server.cfg ou secrets.cfg) et lis-le avec GetConvar.",
  },
  'server-code-shipped': {
    category: 'secrets',
    title: 'Code serveur téléchargeable par les joueurs',
    why: "Un fichier serveur est aussi déclaré côté client (ou dans files) : les joueurs le reçoivent et peuvent lire ta logique serveur pour chercher des failles.",
    fix: "Retire ce fichier des client_scripts et de files s'il n'est pas utilisé côté client.",
  },
  'syntax-error': {
    category: 'bugs',
    title: 'Erreur de syntaxe',
    why: "Ce fichier ne se chargera pas : toute la ressource peut planter au démarrage.",
    fix: "Corrige la ligne indiquée (end oublié, parenthèse, virgule dans une table…).",
  },
  'manifest-missing-file': {
    category: 'structure',
    title: 'Fichier déclaré mais introuvable',
    why: "Le manifeste charge un fichier qui n'existe pas : erreur au démarrage de la ressource.",
    fix: "Corrige le chemin ou retire la ligne du manifeste.",
  },
  'manifest-missing-dependency': {
    category: 'structure',
    title: 'Dépendance introuvable',
    why: "La ressource dépend d'une ressource absente du dossier analysé : elle refusera de démarrer.",
    fix: "Ajoute la ressource manquante, ou retire la dépendance si elle n'est plus utile.",
  },
  'manifest-missing-module': {
    category: 'structure',
    title: 'Module client absent du manifeste',
    why: "Un script client charge ce module avec require, mais le fichier n'est pas déclaré dans files ou client_scripts : il ne sera pas envoyé aux joueurs.",
    fix: "Ajoute le fichier (ou un motif comme 'modules/**.lua') dans files.",
  },
  'manifest-no-fx-version': {
    category: 'structure',
    title: 'fx_version manquant',
    why: "Sans fx_version, FiveM traite la ressource comme obsolète et affiche un avertissement.",
    fix: "Ajoute fx_version 'cerulean' en haut du manifeste.",
  },
  'manifest-no-lua54': {
    category: 'structure',
    title: 'Lua 5.4 non activé',
    why: "Sans lua54 'yes', la ressource tourne en Lua 5.3, plus lent, sans les nouveautés du langage.",
    fix: "Ajoute lua54 'yes' dans le manifeste.",
  },
  'file-unused': {
    category: 'structure',
    title: 'Fichier jamais chargé',
    why: "Ce fichier Lua n'est déclaré nulle part dans le manifeste ni chargé par require : il ne sert à rien.",
    fix: "Supprime-le s'il est obsolète, ou déclare-le dans le manifeste.",
  },
};
