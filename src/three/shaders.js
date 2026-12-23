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
