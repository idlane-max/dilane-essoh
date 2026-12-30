# Conventions du projet

Portfolio statique en JavaScript simple. Priorité à la simplicité, à la lisibilité et à la légèreté.

## 1. Principes

- Pas de framework, de build, de `package.json` ni de nouvelle dépendance.
- Pas de police, de script ou de style chargé depuis un autre site.
- Chemins relatifs (`./assets/...`, `./templates/...`) : le site est publié sous `/dilane-essoh/`. Seul l'aperçu de partage (`og:url`, `og:image`) utilise des adresses absolues.
- N'afficher que des informations vraies. Le pied de page annonce des images compressées, des animations légères et aucun framework : cela doit le rester.

## 2. Navigation

`scripts/router.js` lit l'adresse, choisit le parcours (`data-journey` sur `<html>`) et charge le template dans `#app-content`.

- L'en-tête et le pied de page sont dans `index.html`, jamais dans les templates.
- Le parcours RH est une seule page. Chaque adresse `#rh/...` correspond à une section `[data-section]` de `templates/rh.html`.
- Le parcours technique a une page par adresse, déclarée dans `pages`.
- Les anciennes adresses sont dans `legacyRoutes` : ne pas les retirer.
- Un bloc utilisé sur plusieurs pages est un `<template>` de `index.html`, inséré avec `data-include`.

Pour ajouter une page : la déclarer dans `router.js` (`pages` et l'expression de `parse`), ajouter son lien `data-page` dans l'en-tête, sa section dans `rh.html`, son template technique et le titre de ses onglets dans `i18n.js`.

## 3. Projets

- Une carte porte `data-category` (`cybersecurity`, `systems-network` ou `dev`) et `data-project`.
- Son détail est un `<dialog id="projet-xxx">`, ouvert par `#technique/portfolio/xxx`.
- Le résumé, les technologies et les liens du détail sont copiés depuis la carte : les écrire une seule fois.
- Le nombre de projets par filtre est calculé. Le total « 19 projets » est écrit dans la page : le mettre à jour.

## 4. Langues

- Le français est le texte d'origine, écrit dans le HTML. `scripts/i18n.js` contient l'anglais.
- La clé est le texte français exact, avec les espaces réduits à un seul.
- Un texte ajouté par un script passe par `siteI18n.setText(element, 'texte français')`.
- Tout nouveau texte a sa traduction. Tout texte retiré emporte la sienne, après avoir vérifié les scripts et les titres d'onglets composés par le routeur.

## 5. Styles

- Une seule feuille : `styles/refonte.css`. Les nouvelles classes commencent par `rf-`.
- Les couleurs viennent des variables de thème, en clair et en sombre. `--shared-green` est le vert identique dans les deux parcours : ne pas le changer dans un seul thème.
- Textes : 12 px minimum pour les mentions, 14 px pour les textes utiles, 16 px pour les paragraphes.
- Contraste de 4,5:1 minimum pour le texte courant.
- Pas de débordement à 360, 768, 1024 et 1440 px.
- Les animations restent courtes et s'arrêtent avec `prefers-reduced-motion`.

## 6. Images et fichiers

- Photos en WebP, 800 px maximum, avec `width` et `height`.
- Icônes dans `assets/icons.svg`, une par `<symbol>`.
- Les quatre CV gardent leur nom : ils sont liés directement et téléchargés sous ce nom.
- `apercu-partage.jpg` est une capture de l'accueil en 1200 x 630 : la refaire si l'accueil change.
- Après une modification d'un script ou d'un style, changer le numéro `?v=` dans `index.html`.

## 7. Formulaire de contact

- Garder les identifiants `cyber-contact-form` et `contact-status`, l'adresse Formspree et le champ caché anti-robot `_gotcha`.
- `secureContactForm()` (`router.js`) contrôle la saisie et refuse `<` et `>`. `script.js` envoie le message.
- Les messages s'affichent dans la page, jamais dans une alerte du navigateur.
- Tester l'envoi en le simulant, sans vrai message.

## 8. Accessibilité

- Tout est utilisable au clavier, avec un focus visible.
- Un lien ou un bouton avec du texte visible garde ce texte dans son nom vocal.
- Le routeur déplace le focus vers le contenu à chaque changement de page.
- Un lien ouvert dans un nouvel onglet porte `rel="noopener noreferrer"`.

## 9. Sécurité

- La Content-Security-Policy est dans une balise `<meta>` de `index.html`. Un nouveau service externe doit y être ajouté.
- Pas de script dans le HTML ou les templates, pas d'attribut `onclick` ni `style` : ils seraient bloqués. Le code d'une page va dans `scripts/`.
- Aucun secret, jeton ou chemin personnel dans le dépôt : tout y est public.

## 10. Avant de valider

- [ ] Chaque adresse s'ouvre directement, survit à un rechargement, et Précédent fonctionne
- [ ] FR et EN complets, sur les deux parcours
- [ ] Aucun débordement aux quatre largeurs
- [ ] CV, filtres, détails, veille et formulaire (simulé) fonctionnent
- [ ] Navigation au clavier et mouvement réduit
- [ ] Aucune erreur dans la console, aucune requête en 404
