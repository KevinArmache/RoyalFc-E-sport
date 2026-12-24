// Morceaux de shaders communs. Les matériaux écrivent leurs couleurs sans conversion : mêmes
// valeurs que le CSS de la page.

export const MATCAP = /* glsl */ `
  // Point de la matière qui correspond à une surface orientée selon n, vue depuis v.
  vec2 matcapPoint(vec3 n, vec3 v) {
    vec3 x = normalize(vec3(v.z, 0.0, -v.x));
    vec3 y = cross(v, x);
    return vec2(dot(x, n), dot(y, n)) * 0.49 + 0.5;
  }
  // Grain d'un niveau de couleur : évite les bandes dans les dégradés.
  float dither(vec2 p) {
    return (fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
  }
`;

// Écran partagé entre les deux équipes (frame.js, cut). Les morceaux de l'objet proches de la ligne se
// détachent, et ce qui la touche rougeoie. Sans partage, uCut.w vaut 0 et rien ne change.
export const CUT_VERTEX = /* glsl */ `
  uniform vec4 uCut;
  varying float vCut;
  // Distance à la ligne d'un point projeté, en rayons de l'objet. Négative du côté visible.
  float cutAt(vec4 projected) {
    return dot(uCut.xyz, vec3(projected.xy / max(projected.w, 0.01), 1.0));
  }
  // Part du détachement d'un morceau, selon la place de son milieu.
  float peelAt(vec3 middle) {
    if (uCut.w <= 0.0) return 0.0;
    return uCut.w * smoothstep(-0.62, 0.1, cutAt(projectionMatrix * modelViewMatrix * vec4(middle, 1.0)));
  }
`;

export const CUT_FRAGMENT = /* glsl */ `
  uniform vec4 uCut;
  uniform vec3 uBurn;
  varying float vCut;
  vec3 burn(vec3 color) {
    if (uCut.w <= 0.0) return color;
    float near = max(-vCut, 0.0);
    return mix(color, uBurn, uCut.w * 0.75 * exp(-near * 11.0)) + uBurn * uCut.w * 0.5 * exp(-near * 42.0);
  }
`;

export const LINES = /* glsl */ `
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    return length(p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0));
  }
  // Trait net à toute distance : jamais plus fin qu'un pixel et demi.
  float stroke(float d, float halfWidth, float px) {
    float w = max(halfWidth, px * 0.75);
    return 1.0 - smoothstep(w - px * 0.75, w + px * 0.75, d);
  }
`;
