// Univers 3D déjà chargés, un par équipe. Chaque scène s'inscrit ici en arrivant (football/scene.jsx,
// esport/scene.jsx) :
//
//   poseAt(type, phase, view), mixPose(a, b, t)   mise en scène selon le défilement (framing.js)
//   poke(event, type)                             geste du visiteur sur l'objet
//   animate(pose, { dt, time, pointer, type })    vie propre : complète la pose, place ball et focus
//                                                 dans frames[équipe]
export const worlds = {};
