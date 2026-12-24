# Modèles 3D

Le site ne charge que `src/assets/models` et `src/assets/stills`. Ce dossier contient de quoi les refaire.

| Fichier | Rôle |
|---|---|
| `build_football.py` | Construit le ballon, la couronne, le but, le filet et le plot |
| `build_esport.py` | Construit la manette et la couronne de l'e-sport |
| `pad_shape.py` | La forme de la manette, en millimètres : c'est ici qu'on la retouche |
| `common.py` | Outils communs aux deux constructions |
| `football.blend`, `esport.blend` | Le résultat, à ouvrir dans Blender pour regarder ou essayer |
| `render_matcaps.py` | Photographie les matières (blanc, noir, chrome, graphite, or) sur une sphère |
| `tools/` | Compresse les modèles et les matières pour le web |

Les scripts font foi : une retouche faite à la main dans un fichier `.blend` disparaît à la
reconstruction suivante. Les textures du cuir, la pelouse, le tracé du terrain, la piste de rythme, les
circuits et les ombres ne sont pas ici, ils sont calculés sur le site (`src/three`).

## Reconstruire

Testé avec Blender 5.3 et Node 24. Depuis la racine du projet, `<temp>` étant un dossier temporaire :

```
blender --background --factory-startup --python assets/3d/build_football.py -- <temp>/models
blender --background --factory-startup --python assets/3d/build_esport.py -- <temp>/models
blender --background --factory-startup --python assets/3d/render_matcaps.py -- <temp>/matcaps

cd assets/3d/tools
npm install
node pack.mjs <temp>/models ../../../src/assets/models
node matcaps.mjs <temp>/matcaps ../../../src/assets/models
```

Copie ensuite `football.blend` et `esport.blend` de `<temp>/models` dans ce dossier.

À respecter en changeant un modèle :

- Le rayon du ballon vaut 1, et la manette a 1 unité pour 64 mm. Toute la mise en scène en dépend
  (`src/three/football/poses.js` et `src/three/esport/poses.js`).
- Les coordonnées UV sont lues par les shaders : numéro du panneau et distance à son centre pour le
  ballon, souplesse de chaque nœud pour le filet, numéro de la pièce et lumière reçue pour la manette.
- L'ordre des pièces de la manette est le même dans `build_esport.py` et dans `src/three/esport/pad.js`.
  Les places des touches, les bords des coques et la bande de lumière y sont repris aussi, comme dans
  `src/three/esport/pads.jsx`.
- La manette reprend la forme des manettes de salon actuelles, jamais une marque : son bouton du milieu
  est la couronne du club.
- 150 Ko au maximum par fichier.

## Images fixes

`src/assets/stills` remplace la 3D pendant son chargement, sans WebGL et quand le visiteur demande moins
d'animations. Ce sont des captures de la vraie scène sur fond transparent, en densité 2, converties
en WebP. `ball.webp`, `crowned.webp`, `pad.webp` et `pad-crowned.webp` ont exactement le cadre de
l'élément `data-scene-anchor` : la 3D prend leur place sans décalage. Si un objet change de forme ou de
pose, il faut les refaire.

| Football | E-sport | Moment |
|---|---|---|
| `ball.webp` | `pad.webp` | Ouverture de la page, page d'entrée et passage d'une équipe à l'autre |
| `burst.webp` | `pad-parts.webp` | Origines, en pièces |
| `lane-light.webp`, `lane-dark.webp` | `track-light.webp`, `track-dark.webp` | Entraînement, un par thème |
| (dessin dans `stills.jsx`) | `duel-light.webp`, `duel-dark.webp` | Compétition, un par thème |
| `crowned.webp` | `pad-crowned.webp` | Palmarès, avec la couronne |
