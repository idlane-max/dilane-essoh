# Portfolio - Dilane ESSOH

Mon portfolio, construit comme un site statique en HTML, CSS et JavaScript, sans framework ni étape de build.

Site : https://idlane-max.github.io/dilane-essoh/

Un accueil à deux portails mène à deux parcours :

- **RH** (thème clair) : une seule page avec mon profil, mon parcours, quatre projets expliqués simplement, la veille et le contact ;
- **technique** (thème sombre) : des pages séparées pour les compétences, les 19 projets avec filtres et détails, la veille et le contact.

Le site est disponible en français et en anglais.

## Adresses

| Adresse | Contenu |
|---|---|
| vide ou `#accueil` | Les deux portails |
| `#rh`, `#rh/cv`, `#rh/portfolio`, `#rh/veille`, `#rh/contact` | Parcours RH, ouvert à la bonne section |
| `#technique`, `#technique/cv`, `#technique/portfolio`, `#technique/veille`, `#technique/contact` | Parcours technique |
| `#technique/portfolio/nexus360` (par exemple) | Détail d'un projet |

Les anciennes adresses (`#maison`, `#cv`, `#portefeuille`, `#blog`, `#contact`) sont redirigées. Une adresse inconnue mène à `#rh`.

## Structure du projet

```text
.
├── index.html              # En-tête, pied de page et blocs communs (CV, formulaire, compétences)
├── assets/                 # Icônes, portrait, aperçu de partage et quatre CV en PDF
├── scripts/
│   ├── i18n.js             # Traductions et changement de langue
│   ├── cv.js               # Menu de choix du CV
│   ├── rh.js               # Derniers articles de veille du parcours RH
│   ├── veille.js           # Page de veille du parcours technique
│   ├── router.js           # Adresses, chargement des pages, contrôle du formulaire
│   ├── script.js           # Envoi du formulaire
│   └── portefeuille.js     # Filtres et détails des projets
├── styles/
│   └── refonte.css         # Seule feuille de style : thèmes, composants, largeurs
└── templates/
    ├── accueil.html        # Les deux portails
    ├── rh.html             # Tout le parcours RH
    ├── home.html           # Accueil technique
    ├── cv.html             # Compétences et parcours
    ├── portefeuille.html   # Les 19 projets et leurs détails
    ├── blog.html           # Veille
    └── contact.html        # Contact
```

## Démarrage local

Les pages sont chargées avec `fetch` : il faut un serveur local, ouvrir `index.html` directement ne suffit pas.

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000.

Avec l'extension Live Server de VS Code, le site s'affiche mais le rechargement automatique est bloqué par la Content-Security-Policy, qui refuse les scripts ajoutés dans la page.

## Services externes

- **Formspree** transmet les messages du formulaire de contact.
- **L'API Hacker News d'Algolia** fournit les articles de la veille.

Rien d'autre n'est chargé depuis l'extérieur : ni police, ni bibliothèque. La Content-Security-Policy de `index.html` n'autorise que le site et ces deux services.

## Vérifier une modification

Il n'y a pas de test automatisé. Les points à contrôler dans un navigateur sont dans [CONVENTIONS.md](CONVENTIONS.md).

## Licence

Ce projet est mon portfolio personnel. Les contenus et les visuels sont réservés à mon usage professionnel. Les icônes viennent de [Lucide](https://lucide.dev/license) (licence ISC).
