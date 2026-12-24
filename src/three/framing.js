// Cadrage et fondus communs aux deux équipes. Une pose dit où sont la caméra, l'objet et le décor
// pour un chapitre et un avancement donnés ; view décrit l'écran.

import { lerp, slerp, smooth } from "./math";

// Valeur en paysage, valeur en portrait.
export const pick = (view, landscape, portrait) => lerp(landscape, portrait, view.portrait);

// Distance à laquelle un objet de rayon `radius` occupe `pixels` de rayon à l'écran.
export const distanceFor = (view, fov, pixels, radius = 1) =>
  Math.hypot(view.height / 2 / Math.tan((fov * Math.PI) / 360) / pixels, 1) * radius;

// Même chose avec le diamètre de l'objet en part de la hauteur (paysage) ou de la largeur (portrait).
// widest : en paysage, part de la largeur à ne pas dépasser, pour rester à côté du texte.
export const fit = (view, fov, landscape, portrait, radius = 1, widest = Infinity) =>
  distanceFor(view, fov, pick(view, Math.min(landscape * view.visible, widest * view.width) / 2, (portrait * view.width) / 2), radius);

// Cadre réservé à l'objet en haut de la page, ou à défaut le milieu de l'écran.
export const anchorOf = (view) =>
  view.anchor ?? { x: view.width * 0.5, y: view.visible * 0.4, r: Math.min(view.width, view.visible) * 0.3 };

// Réunit les poses d'une équipe. rest : valeurs au repos, poses : une fonction par type de chapitre.
//
// scenery : décors propres à un chapitre. Dans un fondu, celui qu'on quitte s'efface d'abord, celui
// qui arrive n'apparaît qu'à la fin. Entre les deux, il ne reste que l'objet.
export function createPoses({ rest, poses, scenery }) {
  return {
    hasPose: (type) => Object.hasOwn(poses, type),
    poseAt: (type, phase, view) => ({ ...rest, ...poses[type](phase, view) }),
    mixPose(a, b, t) {
      const result = {};
      for (const key of Object.keys(a)) {
        if (key === "q" || key === "rq") result[key] = slerp(a[key], b[key], t);
        else if (scenery.has(key)) {
          result[key] = Math.max(Math.min(a[key], b[key]), a[key] * (1 - smooth(t, 0, 0.35)), b[key] * smooth(t, 0.6, 1));
        }
        // La distance varie en proportion : un plongeon garde une vitesse régulière.
        else if (key === "dist") result.dist = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), t));
        else result[key] = lerp(a[key], b[key], t);
      }
      return result;
    },
  };
}
