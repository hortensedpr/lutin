# Lutin · Cadeaux & occasions

Gérer ses cadeaux de Noël et toute l'année : occasions, budget, listes d'envies, idées et historique.

<p><img src="docs/captures/lutin-desk-fr.jpg" width="62%" alt="Capture ordinateur"> <img src="docs/captures/lutin-m2-fr.jpg" width="20%" alt="Capture téléphone"></p>

**Démo :** https://lutin-cadeaux.vercel.app

## Ce que fait l'appli
- Agenda des occasions (anniversaires, Noël, fêtes, mariages…) avec rappels quand aucun cadeau n'est prévu.
- Suivi de chaque cadeau : idée, acheté, emballé, offert. L'historique évite d'offrir deux fois la même chose.
- Budget par année, montant dépensé et reste.
- Fiches des proches et listes d'envies, y compris la sienne.
- 5 langues (français, anglais, espagnol, allemand, portugais).
- Appli installable qui fonctionne hors ligne. Les données restent sur l'appareil.
- Guide intégré : à quoi sert l'appli, comment elle marche et comment l'installer.

## Technique
HTML/CSS/JavaScript sans framework (`public/`). Le build (`build.mjs`, esbuild + sharp) minifie le code et génère les icônes. En-têtes de sécurité stricts (CSP, HSTS…) dans `vercel.json`.

```
npm install && npm run build   # produit dist/
```

---
*Offline-first gift planner PWA (occasions, budget, wishlists, history), 5 languages, vanilla JS with an esbuild build step and a strict CSP.*
