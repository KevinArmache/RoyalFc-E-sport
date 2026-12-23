// Une scène par équipe, chargée quand on ouvre sa première page.
export const loadScene = {
  football: () => import("./football/scene"),
  esport: () => import("./esport/scene"),
};
