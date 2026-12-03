// Données du plan interactif (projects).
window.PLAN_DATA = window.PLAN_DATA || {};
window.PLAN_DATA.projects = [
  {
    "id": "orbite",
    "name": "Orbite",
    "date": "2025-11",
    "kind": {
      "fr": "Web",
      "en": "Web"
    },
    "icon": "stack",
    "pitch": {
      "fr": "Outil de prospection : appels, relances et contacts au même endroit.",
      "en": "Prospecting tool: calls, follow-ups and contacts in one place."
    },
    "problem": {
      "fr": "Les commerciaux perdaient le fil des relances entre un tableur, leurs mails et des notes papier.",
      "en": "Sales reps lost track of follow-ups across a spreadsheet, their inbox and paper notes."
    },
    "role": {
      "fr": "Conception et développement, seul.",
      "en": "Design and development, solo."
    },
    "result": {
      "fr": "Utilisé chaque jour par 6 commerciaux (exemple).",
      "en": "Used daily by 6 sales reps (example)."
    },
    "stack": [
      "TypeScript",
      "React",
      "PostgreSQL",
      "SQL",
      "Docker"
    ],
    "links": {
      "repo": "https://github.com/TON-COMPTE/orbite",
      "demo": ""
    },
    "image": "",
    "layers": [
      {
        "name": {
          "fr": "Interface",
          "en": "Interface"
        },
        "tech": "React"
      },
      {
        "name": {
          "fr": "API",
          "en": "API"
        },
        "tech": "TypeScript"
      },
      {
        "name": {
          "fr": "Données",
          "en": "Data"
        },
        "tech": "PostgreSQL"
      }
    ],
    "architecture": {
      "nodes": [
        {
          "id": "ui",
          "label": "React",
          "x": 70,
          "y": 130
        },
        {
          "id": "api",
          "label": "API Node",
          "x": 250,
          "y": 130
        },
        {
          "id": "db",
          "label": "PostgreSQL",
          "x": 430,
          "y": 70
        },
        {
          "id": "csv",
          "label": "Export CSV",
          "x": 430,
          "y": 190
        }
      ],
      "edges": [
        [
          "ui",
          "api"
        ],
        [
          "api",
          "db"
        ],
        [
          "api",
          "csv"
        ]
      ]
    },
    "versions": [
      {
        "v": "v1",
        "date": "2025-11",
        "note": {
          "fr": "Première version : tout sur un seul écran.",
          "en": "First version: everything on one screen."
        },
        "image": ""
      },
      {
        "v": "v2",
        "date": "2026-11",
        "note": {
          "fr": "Refonte en trois onglets après les retours des utilisateurs.",
          "en": "Redesign into three tabs after user feedback."
        },
        "image": ""
      }
    ],
    "beforeAfter": {
      "label": {
        "fr": "Écran principal, avant et après la refonte",
        "en": "Main screen, before and after the redesign"
      },
      "before": "",
      "after": ""
    },
    "secret": {
      "fr": "Anecdote cachée sur ce projet (à remplir).",
      "en": "Hidden anecdote about this project (to fill in)."
    }
  },
  {
    "id": "smash",
    "name": "Smash",
    "date": "2026-03",
    "kind": {
      "fr": "Vision",
      "en": "Vision"
    },
    "icon": "vision",
    "pitch": {
      "fr": "Statistiques de volley extraites automatiquement d'une vidéo de match.",
      "en": "Volleyball statistics extracted automatically from match footage."
    },
    "problem": {
      "fr": "Compter les actions de chaque joueur demandait de revoir tout le match à la main.",
      "en": "Counting each player's actions meant rewatching the whole match by hand."
    },
    "role": {
      "fr": "Conception, annotation du jeu de données, pipeline.",
      "en": "Design, dataset annotation, pipeline."
    },
    "result": {
      "fr": "Prototype fonctionnel sur des matchs de club (exemple).",
      "en": "Working prototype on club matches (example)."
    },
    "stack": [
      "Python",
      "OpenCV",
      "PyTorch"
    ],
    "links": {
      "repo": "https://github.com/TON-COMPTE/smash",
      "demo": ""
    },
    "image": "",
    "layers": [
      {
        "name": {
          "fr": "Statistiques",
          "en": "Statistics"
        },
        "tech": "Python"
      },
      {
        "name": {
          "fr": "Suivi",
          "en": "Tracking"
        },
        "tech": "OpenCV"
      },
      {
        "name": {
          "fr": "Détection",
          "en": "Detection"
        },
        "tech": "PyTorch"
      }
    ],
    "architecture": {
      "nodes": [
        {
          "id": "vid",
          "label": "Vidéo",
          "x": 60,
          "y": 130
        },
        {
          "id": "det",
          "label": "Détection",
          "x": 200,
          "y": 130
        },
        {
          "id": "trk",
          "label": "Suivi",
          "x": 340,
          "y": 130
        },
        {
          "id": "sts",
          "label": "Stats",
          "x": 480,
          "y": 130
        }
      ],
      "edges": [
        [
          "vid",
          "det"
        ],
        [
          "det",
          "trk"
        ],
        [
          "trk",
          "sts"
        ]
      ]
    },
    "versions": [
      {
        "v": "v1",
        "date": "2026-03",
        "note": {
          "fr": "Détecteur généraliste, beaucoup de pertes d'identité.",
          "en": "Generic detector, many identity losses."
        },
        "image": ""
      },
      {
        "v": "v2",
        "date": "2026-09",
        "note": {
          "fr": "Modèle entraîné sur un jeu de données annoté à la main.",
          "en": "Model trained on a hand-annotated dataset."
        },
        "image": ""
      }
    ],
    "beforeAfter": null,
    "secret": {
      "fr": "Anecdote cachée sur ce projet (à remplir).",
      "en": "Hidden anecdote about this project (to fill in)."
    }
  },
  {
    "id": "balise",
    "name": "Balise",
    "date": "2025-04",
    "kind": {
      "fr": "Réseau",
      "en": "Network"
    },
    "icon": "radar",
    "pitch": {
      "fr": "Supervision d'un réseau simulé, avec une alerte avant la panne.",
      "en": "Monitoring of a simulated network, alerting before it fails."
    },
    "problem": {
      "fr": "Repérer un lien saturé avant que le service tombe, sans regarder les courbes en permanence.",
      "en": "Spot a saturated link before the service goes down, without staring at graphs."
    },
    "role": {
      "fr": "Back-end, en binôme.",
      "en": "Back end, in a pair."
    },
    "result": {
      "fr": "Démo soutenue en fin de semestre (exemple).",
      "en": "Demo presented at the end of term (example)."
    },
    "stack": [
      "Go",
      "Prometheus",
      "Docker"
    ],
    "links": {
      "repo": "https://github.com/TON-COMPTE/balise",
      "demo": ""
    },
    "image": "",
    "layers": [
      {
        "name": {
          "fr": "Alertes",
          "en": "Alerts"
        },
        "tech": "Go"
      },
      {
        "name": {
          "fr": "Métriques",
          "en": "Metrics"
        },
        "tech": "Prometheus"
      },
      {
        "name": {
          "fr": "Réseau simulé",
          "en": "Simulated network"
        },
        "tech": "Docker"
      }
    ],
    "architecture": {
      "nodes": [
        {
          "id": "r1",
          "label": "Routeur A",
          "x": 70,
          "y": 70
        },
        {
          "id": "r2",
          "label": "Routeur B",
          "x": 70,
          "y": 190
        },
        {
          "id": "prom",
          "label": "Prometheus",
          "x": 280,
          "y": 130
        },
        {
          "id": "alert",
          "label": "Alertes Go",
          "x": 480,
          "y": 130
        }
      ],
      "edges": [
        [
          "r1",
          "prom"
        ],
        [
          "r2",
          "prom"
        ],
        [
          "prom",
          "alert"
        ]
      ]
    },
    "versions": [],
    "beforeAfter": null,
    "secret": {
      "fr": "Anecdote cachée sur ce projet (à remplir).",
      "en": "Hidden anecdote about this project (to fill in)."
    }
  },
  {
    "id": "atlas",
    "name": "Atlas",
    "date": "2025-01",
    "kind": {
      "fr": "Données",
      "en": "Data"
    },
    "icon": "database",
    "pitch": {
      "fr": "Base de données d'un réseau de 12 bibliothèques, modélisée de bout en bout.",
      "en": "Database for a network of 12 libraries, modelled end to end."
    },
    "problem": {
      "fr": "Gérer prêts, réservations et stocks de 12 sites sans doublons ni incohérences.",
      "en": "Handle loans, reservations and stock across 12 sites without duplicates or inconsistencies."
    },
    "role": {
      "fr": "Modélisation et requêtes, en binôme.",
      "en": "Modelling and queries, in a pair."
    },
    "result": {
      "fr": "Projet noté en fin de module (exemple).",
      "en": "Graded at the end of the module (example)."
    },
    "stack": [
      "PostgreSQL",
      "SQL"
    ],
    "links": {
      "repo": "https://github.com/TON-COMPTE/atlas",
      "demo": ""
    },
    "image": "",
    "layers": [
      {
        "name": {
          "fr": "Requêtes",
          "en": "Queries"
        },
        "tech": "SQL"
      },
      {
        "name": {
          "fr": "Contraintes",
          "en": "Constraints"
        },
        "tech": "PL/pgSQL"
      },
      {
        "name": {
          "fr": "Schéma",
          "en": "Schema"
        },
        "tech": "PostgreSQL"
      }
    ],
    "architecture": {
      "nodes": [
        {
          "id": "lec",
          "label": "Lecteur",
          "x": 70,
          "y": 130
        },
        {
          "id": "pret",
          "label": "Prêt",
          "x": 250,
          "y": 70
        },
        {
          "id": "res",
          "label": "Réservation",
          "x": 250,
          "y": 190
        },
        {
          "id": "ex",
          "label": "Exemplaire",
          "x": 450,
          "y": 130
        }
      ],
      "edges": [
        [
          "lec",
          "pret"
        ],
        [
          "lec",
          "res"
        ],
        [
          "pret",
          "ex"
        ],
        [
          "res",
          "ex"
        ]
      ]
    },
    "versions": [],
    "beforeAfter": null,
    "secret": {
      "fr": "Anecdote cachée sur ce projet (à remplir).",
      "en": "Hidden anecdote about this project (to fill in)."
    }
  },
  {
    "id": "echo",
    "name": "Écho",
    "date": "2024-12",
    "kind": {
      "fr": "IA",
      "en": "AI"
    },
    "icon": "chat",
    "pitch": {
      "fr": "Assistant qui répond sur une documentation technique en citant ses sources.",
      "en": "Assistant that answers questions about technical docs and cites its sources."
    },
    "problem": {
      "fr": "Trouver la bonne réponse dans une documentation de 400 pages prenait trop de temps.",
      "en": "Finding the right answer in 400 pages of documentation took too long."
    },
    "role": {
      "fr": "Développement, seul.",
      "en": "Development, solo."
    },
    "result": {
      "fr": "Archivé ; retour d'expérience rédigé (exemple).",
      "en": "Archived; write-up of lessons learned (example)."
    },
    "stack": [
      "Python",
      "FastAPI",
      "Docker"
    ],
    "links": {
      "repo": "https://github.com/TON-COMPTE/echo",
      "demo": ""
    },
    "image": "",
    "layers": [
      {
        "name": {
          "fr": "API",
          "en": "API"
        },
        "tech": "FastAPI"
      },
      {
        "name": {
          "fr": "Recherche",
          "en": "Retrieval"
        },
        "tech": "Python"
      },
      {
        "name": {
          "fr": "Documents",
          "en": "Documents"
        },
        "tech": "Docker"
      }
    ],
    "architecture": {
      "nodes": [
        {
          "id": "doc",
          "label": "Docs",
          "x": 60,
          "y": 130
        },
        {
          "id": "idx",
          "label": "Index",
          "x": 210,
          "y": 130
        },
        {
          "id": "api",
          "label": "FastAPI",
          "x": 360,
          "y": 130
        },
        {
          "id": "usr",
          "label": "Question",
          "x": 510,
          "y": 130
        }
      ],
      "edges": [
        [
          "doc",
          "idx"
        ],
        [
          "idx",
          "api"
        ],
        [
          "usr",
          "api"
        ]
      ]
    },
    "versions": [],
    "beforeAfter": null,
    "secret": {
      "fr": "Anecdote cachée sur ce projet (à remplir).",
      "en": "Hidden anecdote about this project (to fill in)."
    }
  }
];
