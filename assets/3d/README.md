# Modèles 3D

Le site ne charge que `public/models` et `public/stills`. Ce dossier contient de quoi les refaire.

| Fichier | Rôle |
|---|---|
| `build_football.py` | Construit le ballon, la couronne, le but, le filet et le plot |
| `football.blend` | Le résultat, à ouvrir dans Blender pour regarder ou essayer |
| `render_matcaps.py` | Photographie les trois matières (blanc, noir, chrome) sur une sphère |
| `tools/` | Compresse les modèles et les matières pour le web |

Les scripts font foi : une retouche faite à la main dans `football.blend` disparaît à la
reconstruction suivante. Les textures du cuir, la pelouse, le tracé du terrain et les ombres ne sont
pas ici, ils sont calculés sur le site (`src/three/shaders.js`).

## Reconstruire

Testé avec Blender 5.3 et Node 24. Depuis la racine du projet, `<temp>` étant un dossier temporaire :

```
blender --background --factory-startup --python assets/3d/build_football.py -- <temp>/models
blender --background --factory-startup --python assets/3d/render_matcaps.py -- <temp>/matcaps

cd assets/3d/tools
npm install
node pack.mjs <temp>/models ../../../public/models
node matcaps.mjs <temp>/matcaps ../../../public/models
```

Copie ensuite `<temp>/models/football.blend` dans ce dossier.

À respecter en changeant un modèle :

- Le rayon du ballon vaut 1. Toute la mise en scène en dépend (`src/three/football/poses.js`).
- Les deuxièmes coordonnées UV sont lues par les shaders : numéro du panneau et distance à son
  centre pour le ballon, souplesse de chaque nœud pour le filet.
- 150 Ko au maximum par fichier.

## Images fixes

`public/stills` remplace la 3D pendant son chargement, sans WebGL et quand le visiteur demande moins
d'animations. Ce sont des captures de la vraie scène sur fond transparent, en densité 2, converties
en WebP. `ball.webp` et `crowned.webp` ont exactement le cadre de l'élément `data-ball-anchor` : la
3D prend leur place sans décalage. Si le ballon ou la couronne change de forme, il faut les refaire.

| Image | Moment de la page `/football` |
|---|---|
| `ball.webp` | Ouverture |
| `burst.webp` | Origines, ballon en pièces |
| `lane-light.webp`, `lane-dark.webp` | Entraînement, thème clair et thème sombre |
| `crowned.webp` | Page `/football/honours`, ballon couronné |
