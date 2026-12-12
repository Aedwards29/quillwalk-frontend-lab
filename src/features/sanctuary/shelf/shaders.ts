/** Shaders for the shelf's living parts. Written for this project; they sample the shelf plate itself. */

export const PLANE_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const NOISE = /* glsl */ `
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return 0.5 * n2(p) + 0.25 * n2(p * 2.1) + 0.125 * n2(p * 4.3); }
// A field of drifting specks: density, size, fall speed (negative rises).
float specks(vec2 q, float cells, float size, float speed, float t, float sway) {
  vec2 g = vec2(q.x * cells, q.y * cells * 1.4 + t * speed);
  vec2 id = floor(g), f = fract(g) - 0.5;
  float r = h21(id);
  f.x += sin(t * (0.6 + r) + r * 20.0) * sway;
  return step(0.55, r) * smoothstep(size, 0.0, length(f - (vec2(h21(id + 7.0), h21(id + 3.0)) - 0.5) * 0.5));
}`;

/**
 * An open-book world. The plane covers the picture inside the book; uMap is the whole plate and uView
 * the picture's rectangle in the plate's uv. The picture is sampled a little off as the head moves (uPar),
 * so it reads as a window into a recess, and what moves in each world is drawn over it.
 */
export const WORLD_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec4 uView; uniform float uT; uniform float uHot; uniform float uKind;
uniform vec2 uPar; uniform vec3 uLight; uniform float uArch; uniform vec2 uPx; uniform float uStill;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 q = vec2(vUv.x, 1.0 - vUv.y);            // y from the top
  float t = uT * (1.0 + uHot * 0.5);
  vec2 size = vec2(uView.z - uView.x, uView.y - uView.w);
  vec2 duv = uPar * 0.012 * vec2(1.0, 1.0);
  vec2 p = vec2(mix(uView.x, uView.z, vUv.x), mix(uView.w, uView.y, vUv.y));
  // The picture moves a little behind its frame as you look.
  p -= duv * size.x;
  // Water-like worlds waver; the sea sways whole.
  if (uKind > 1.5 && uKind < 2.5) {
    p.x += sin(q.y * 38.0 + t * 1.3) * 0.0012 + sin(q.y * 11.0 - t * 0.7) * 0.0016;
    float sub = smoothstep(0.3, 0.0, length((q - vec2(0.62, 0.42)) * vec2(1.0, 1.6)));
    p.y += sub * sin(t * 0.9) * 0.0028; p.x += sub * sin(t * 0.55) * 0.0035;
  }
  if (uKind > 0.5 && uKind < 1.5) {        // falls: the water runs down in strands, the pool ripples
    float fl = smoothstep(0.46, 0.5, q.x) * smoothstep(0.66, 0.62, q.x) * smoothstep(0.1, 0.2, q.y) * smoothstep(0.92, 0.8, q.y);
    p.x += fl * (n2(vec2(q.x * 40.0, q.y * 9.0 - t * 3.0)) - 0.5) * 0.0016;
    p.x += smoothstep(0.8, 0.95, q.y) * sin(q.x * 60.0 + t * 2.0) * 0.0009;
  }
  vec3 c = texture2D(uMap, p).rgb;
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  float on = 1.0 - uStill;

  if (uKind < 0.5) {                        // galaxy: stars twinkle, a comet crosses now and then
    float s = specks(q * vec2(1.0, 0.6), 46.0, 0.16, 0.0, t, 0.0) + specks(q + 0.3, 70.0, 0.11, 0.0, t, 0.0);
    c += vec3(0.85, 0.9, 1.0) * s * (0.4 + 0.6 * sin(t * 2.3 + q.x * 40.0 + q.y * 30.0)) * 0.9 * on;
    c *= 1.0 + 0.05 * on * sin(t * 0.8 + fbm(q * 5.0) * 6.0);
    float ph = fract(t / 9.0); vec2 cp = vec2(1.1 - ph * 1.5, 0.12 + ph * 0.45);
    vec2 d = q - cp; float tail = smoothstep(0.14, 0.0, length(d - vec2(0.07, -0.03)) ) * step(0.0, d.x);
    c += vec3(0.8, 0.9, 1.0) * (smoothstep(0.012, 0.0, length(d)) + tail * 0.35) * step(ph, 0.35) * on;
  } else if (uKind < 1.5) {                 // falls: foam strands and drifting mist
    float fl = smoothstep(0.46, 0.5, q.x) * smoothstep(0.66, 0.62, q.x) * smoothstep(0.1, 0.2, q.y) * smoothstep(0.92, 0.8, q.y);
    float strand = n2(vec2(q.x * 80.0, q.y * 7.0 - t * 2.8));
    c += fl * smoothstep(0.55, 1.0, strand) * (0.25 + lum) * 0.5 * on;
    float mi = smoothstep(0.3, 0.8, fbm(q * vec2(5.0, 8.0) + vec2(t * 0.07, -t * 0.02))) * smoothstep(0.62, 0.95, q.y) * smoothstep(0.1, 0.4, q.x) * smoothstep(0.95, 0.7, q.x);
    c += mi * vec3(0.9, 0.95, 1.0) * 0.18 * on;
  } else if (uKind < 2.5) {                 // sea: shafts of light, caustics, rising bubbles
    float ray = sin(q.x * 14.0 - q.y * 5.0 + t * 0.5) * 0.5 + 0.5;
    c += uLight * pow(ray, 3.0) * smoothstep(0.7, 0.0, q.y) * 0.16 * on;
    float ca = n2(q * vec2(18.0, 12.0) + vec2(t * 0.35, -t * 0.25)) * n2(q * vec2(23.0, 15.0) - vec2(t * 0.3, t * 0.2));
    c += uLight * smoothstep(0.28, 0.5, ca) * smoothstep(0.9, 0.5, q.y) * 0.18 * on;
    c += vec3(0.8, 1.0, 1.0) * specks(q, 26.0, 0.22, -2.2, t, 0.25) * 0.55 * on;
  } else if (uKind < 3.5) {                 // snow: three layers of flakes, stars blink above
    float f = specks(q, 22.0, 0.2, 2.2, t, 0.3) * 0.9 + specks(q + 0.4, 34.0, 0.17, 1.5, t, 0.25) * 0.7 + specks(q + 0.8, 52.0, 0.14, 1.0, t, 0.2) * 0.5;
    c = mix(c, vec3(1.0), clamp(f, 0.0, 1.0) * 0.85 * on);
    c += vec3(0.7, 0.8, 1.0) * specks(q * vec2(1.0, 0.5), 60.0, 0.12, 0.0, t, 0.0) * smoothstep(0.45, 0.2, q.y) * (0.4 + 0.6 * sin(t * 2.0 + q.x * 90.0)) * 0.7 * on;
  } else if (uKind < 4.5) {                 // moon: cloud drifts over it, windows flicker, mist creeps
    float cl = smoothstep(0.5, 0.78, fbm(vec2(q.x * 3.5 - t * 0.05, q.y * 6.0)));
    c *= 1.0 - cl * smoothstep(0.55, 0.15, q.y) * 0.35 * on;
    c += vec3(0.75, 0.82, 1.0) * cl * smoothstep(0.5, 0.1, q.y) * 0.08 * on;
    for (int i = 0; i < 3; i++) {
      vec2 L = i == 0 ? vec2(0.42, 0.47) : i == 1 ? vec2(0.36, 0.55) : vec2(0.47, 0.6);
      float fk = 0.7 + 0.3 * n2(vec2(t * 4.0 + float(i) * 9.0, float(i)));
      c += vec3(1.0, 0.7, 0.3) * exp(-dot((q - L) * vec2(22.0, 22.0), (q - L) * vec2(22.0, 22.0))) * fk * 0.55 * on;
    }
    float mi = smoothstep(0.35, 0.85, fbm(q * vec2(4.0, 9.0) + vec2(t * 0.05, 0.0))) * smoothstep(0.7, 1.0, q.y);
    c += mi * vec3(0.6, 0.7, 0.9) * 0.2 * on;
    float bat = fract(t / 11.0); vec2 bp = vec2(0.05 + bat * 1.0, 0.16 + 0.05 * sin(bat * 20.0));
    vec2 bd = (q - bp) * vec2(1.0, 2.0);
    c *= 1.0 - smoothstep(0.03, 0.0, abs(bd.y) + abs(bd.x) * (0.6 + 0.4 * sin(t * 18.0))) * 0.7 * on;
  } else if (uKind < 5.5) {                 // garden: the fountain sparkles, petals fall, the lamp breathes
    float glow = 0.92 + 0.08 * sin(t * 1.3) + 0.03 * sin(t * 7.0);
    c *= glow;
    c += vec3(1.0, 0.95, 0.8) * specks(q * vec2(1.0, 1.0) + vec2(0.0, 0.2), 38.0, 0.12, 1.8, t, 0.2) * smoothstep(0.5, 0.65, q.y) * smoothstep(0.35, 0.5, q.x) * smoothstep(0.65, 0.5, q.x) * 0.9 * on;
    c = mix(c, vec3(1.0, 0.78, 0.82), specks(q, 18.0, 0.2, 1.3, t, 0.4) * 0.55 * on);
    c += uLight * 0.12 * on * (0.5 + 0.5 * sin(t * 0.9)) * smoothstep(0.7, 0.2, length(q - vec2(0.5, 0.55)));
  } else {                                  // door: the lamplight inside breathes, dust turns in it
    float glow = 0.9 + 0.1 * n2(vec2(t * 3.0, 4.0)) + 0.05 * sin(t * 9.0);
    c *= mix(1.0, glow, on);
    c += vec3(1.0, 0.8, 0.45) * specks(q, 14.0, 0.18, -0.6, t, 0.3) * 0.7 * on;
    c += uLight * 0.1 * on * smoothstep(0.6, 0.0, length(q - vec2(0.5, 0.45)));
  }

  // The round top of an arch, and the edges feathered into the painting around.
  vec2 e = min(vUv, 1.0 - vUv) * size * uPx;      // distance to each edge in plate px
  float m = smoothstep(0.0, 7.0, min(e.x, e.y));
  if (uArch > 0.0) {
    vec2 a = vec2((vUv.x - 0.5) * size.x * uPx.x, (1.0 - vUv.y) * size.y * uPx.y);
    float R = 0.5 * size.x * uPx.x, top = R;
    float inTop = step(a.y, top);
    float ed = length(vec2(a.x, a.y - top)) - R;
    m *= mix(1.0, smoothstep(0.0, -6.0, ed), inTop);
  }
  c *= 1.0 + uHot * 0.22;
  gl_FragColor = vec4(c, m);
  #include <colorspace_fragment>
}`;

/**
 * A bronze figure (or the dragon, or a rope ladder): the plane covers its rectangle on the plate and
 * shows the painting displaced a little, so it breathes and sways; the edges feather into the plate.
 * uAmp swells it for a moment when it is touched.
 */
export const FIGURE_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec4 uRect; uniform float uT; uniform float uAmp; uniform float uPhase;
uniform float uKind; uniform float uHot; uniform vec2 uPx; uniform float uStill;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 size = vec2(uRect.z - uRect.x, uRect.y - uRect.w);
  float up = vUv.y;                                  // 0 at the feet, 1 at the head
  float a = (1.0 + uAmp * 3.0) * (1.0 - uStill);
  float br = sin(uT * 1.5 + uPhase) , sw = sin(uT * 0.7 + uPhase * 1.7);
  vec2 d = vec2(0.0);
  if (uKind < 0.5) {                                 // a person: the chest rises, the head turns a little
    d.y = br * 1.6 * smoothstep(0.1, 0.9, up) * a;
    d.x = sw * 1.1 * pow(up, 2.0) * a;
  } else if (uKind < 1.5) {                          // the dragon: a slow deep breath, the wing lifts
    d.y = br * 2.4 * smoothstep(0.1, 0.8, up) * a + sin(uT * 0.9 + vUv.x * 5.0) * 0.8 * smoothstep(0.5, 1.0, up) * a;
    d.x = sw * 0.8 * up * a;
  } else {                                           // a rope ladder: sways from its top
    d.x = sw * 2.2 * pow(up, 1.5) * a + sin(uT * 1.7 + up * 6.0 + uPhase) * 0.8 * a;
  }
  vec2 p = vec2(mix(uRect.x, uRect.z, vUv.x), mix(uRect.w, uRect.y, vUv.y)) + vec2(-d.x, -d.y) / uPx;
  vec3 c = texture2D(uMap, p).rgb;
  // Lamplight flickers on the bronze.
  float fk = 1.0 + 0.04 * (n2(vec2(uT * 2.0 + uPhase, 1.0)) - 0.5) * 2.0 * (1.0 - uStill);
  c *= fk * (1.0 + uHot * 0.3);
  if (uKind > 0.5 && uKind < 1.5) {                  // embers breathing out of the dragon's nostrils
    vec2 m = vec2(0.14, 0.55);
    float pulse = smoothstep(0.2, 1.0, br * 0.5 + 0.5);
    c += vec3(1.0, 0.45, 0.12) * exp(-dot((vUv - m) * vec2(14.0, 20.0), (vUv - m) * vec2(14.0, 20.0))) * pulse * 0.5 * (1.0 - uStill);
    c += vec3(1.0, 0.7, 0.3) * specks(vUv * vec2(1.0, 1.5), 40.0, 0.14, -0.8, uT, 0.2) * smoothstep(0.4, 0.0, length(vUv - m)) * 0.8 * (1.0 - uStill);
  }
  vec2 e = min(vUv, 1.0 - vUv) * size * uPx;
  float m = smoothstep(0.0, 10.0, min(e.x, e.y));
  gl_FragColor = vec4(c, m);
  #include <colorspace_fragment>
}`;
