export const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() { vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }
`;

/**
 * One pass over the painting: depth parallax, then the living details, all in painting pixels.
 * Fire: heat shimmer and flicker, with its glow on the room. Window: drifting cloud, the hour,
 * rain, snow and lightning. Globe: turning continents under the painted highlight. Curtains: the
 * painted velvet drawn across. Lamps: the room falls back to fire and window light as they dim.
 */
export const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uArt;
uniform sampler2D uDepth;
uniform vec2 uCenter;
uniform vec2 uSize;
uniform vec2 uLook;
uniform float uTime;
uniform float uLamp;
uniform float uCurtain;
uniform float uSpin;
uniform float uCloud;
uniform float uRain;
uniform float uSnow;
uniform float uFlash;
uniform float uNight;
uniform vec3 uSkyTint;
uniform float uSkyLight;
uniform vec4 uHover;
uniform float uHoverOn;

const vec2 IMG = vec2(1672.0, 941.0);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float box(vec2 p, vec4 r, float s) {
  vec2 a = smoothstep(r.xy - s, r.xy + s, p) * (1.0 - smoothstep(r.zw - s, r.zw + s, p));
  return a.x * a.y;
}
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 art(vec2 px) { return texture2D(uArt, clamp(px / IMG, 0.0005, 0.9995)).rgb; }

void main() {
  vec2 uv = uCenter + (vUv - 0.5) * uSize;

  // Depth parallax: near things slide further than the back wall as you look around.
  vec2 shift = uLook * vec2(0.02, 0.012);
  vec2 suv = uv;
  for (int i = 0; i < 3; i++) { float d = texture2D(uDepth, suv).r; suv = uv + shift * (d - 0.3); }
  vec2 p = suv * IMG;

  // Heat shimmer over the flames, rising.
  float fireBox = box(p, vec4(1395.0, 555.0, 1505.0, 700.0), 10.0);
  float rise = clamp((700.0 - p.y) / 140.0, 0.0, 1.0);
  vec2 wob = vec2(noise(vec2(p.x * 0.05, p.y * 0.04 + uTime * 3.2)) - 0.5, noise(vec2(p.x * 0.04 + 7.0, p.y * 0.05 + uTime * 4.1)) - 0.5);
  p += fireBox * rise * wob * vec2(7.0, 12.0);
  // The river glints.
  float river = box(p, vec4(1000.0, 385.0, 1150.0, 470.0), 4.0);
  p.x += river * sin(p.y * 0.9 + uTime * 1.6) * 0.7;

  vec3 col = art(p);
  float flick = 0.86 + 0.28 * noise(vec2(uTime * 5.0, 1.3)) + 0.08 * noise(vec2(uTime * 17.0, 4.0));
  col *= 1.0 + fireBox * smoothstep(0.35, 0.8, lum(col)) * (flick - 0.9) * 1.4;

  // Window: the hour, cloud, rain, snow, lightning.
  float glass = box(p, vec4(997.0, 147.0, 1155.0, 500.0), 2.0);
  if (glass > 0.0) {
    float l = lum(col);
    float sky = glass * (1.0 - smoothstep(330.0, 360.0, p.y)) * smoothstep(0.32, 0.55, l);
    vec3 w = col * uSkyTint;
    w = mix(w, vec3(lum(w)) * vec3(0.82, 0.86, 0.95), uCloud * 0.55) * mix(1.0, 0.72, uCloud);
    float cl = fbm(vec2(p.x * 0.011 + uTime * 0.018, p.y * 0.028));
    w += sky * (cl - 0.5) * 0.18 * (1.0 - uNight);
    w = mix(w, mix(vec3(0.78, 0.8, 0.86), vec3(0.2, 0.22, 0.3), uNight), sky * uCloud * smoothstep(0.42, 0.72, cl));
    float star = step(0.995, hash(floor(p / 3.0))) * (0.6 + 0.4 * sin(uTime * 2.0 + hash(floor(p / 3.0)) * 30.0));
    w += sky * uNight * (1.0 - uCloud) * star * 0.8;
    vec2 q = vec2(p.x / 3.0, p.y / 46.0 + uTime * 7.0 + hash(vec2(floor(p.x / 3.0), 2.0)) * 9.0);
    w += uRain * smoothstep(0.93, 1.0, hash(floor(q))) * fract(q.y) * 0.32;
    vec2 g = vec2(p.x + sin(uTime + p.y * 0.05) * 4.0, p.y - uTime * 26.0) / 13.0;
    vec2 f = fract(g) - 0.5 - (vec2(hash(floor(g)), hash(floor(g) + 5.0)) - 0.5) * 0.6;
    w += uSnow * smoothstep(0.13, 0.05, length(f)) * step(0.55, hash(floor(g) + 3.0)) * 0.75;
    w += uFlash * 0.9;
    col = mix(col, w, glass);
  }

  // Curtains drawn across from both sides, cut from the painted velvet.
  float reach = uCurtain * 99.0;
  if (reach > 0.5 && p.y > 112.0 && p.y < 602.0) {
    float lx = (p.x - 977.0) / reach;
    float rx = (1175.0 - p.x) / reach;
    float side = lx < rx ? lx : rx;
    if (side > -0.02 && side < 1.0 && p.x > 962.0 && p.x < 1190.0) {
      float u = fract(clamp(side, 0.0, 1.0) * (1.0 + uCurtain * 1.4));
      // Straight velvet from below the valance, stretched to full drop; folds run vertically so it holds.
      vec3 v = art(vec2(930.0 + u * 52.0, 215.0 + (p.y - 112.0) / 490.0 * 105.0));
      v *= 0.8 + 0.25 * smoothstep(112.0, 200.0, p.y);
      v *= 0.82 + 0.3 * smoothstep(1.0, 0.75, side) * (1.0 - smoothstep(0.96, 1.0, side) * 0.5);
      v *= 1.0 - 0.45 * smoothstep(0.9, 1.0, side);
      // Behind whatever stands in front of the window (desk, globe, books).
      float behind = 1.0 - smoothstep(0.06, 0.12, texture2D(uDepth, suv).r);
      col = mix(col, v, behind * smoothstep(-0.02, 0.02, side) * (1.0 - smoothstep(0.985, 1.0, side)));
    }
  }

  // Globe: continents turning under the painted glaze and highlight.
  vec2 gl = (p - vec2(1080.0, 545.0)) / 18.0;
  float rr = dot(gl, gl);
  if (rr < 1.0) {
    float z = sqrt(1.0 - rr);
    float lon = atan(gl.x, z) + uSpin;
    float lat = asin(clamp(gl.y, -1.0, 1.0));
    float land = smoothstep(0.52, 0.6, fbm(vec2(lon * 1.6, lat * 2.2) + 3.0));
    col *= mix(1.0, 0.68, land * smoothstep(1.0, 0.75, rr));
  }

  // Light: lamps dimmed leave the fire and the window.
  vec2 fd = (p - vec2(1440.0, 640.0)) * vec2(1.0, 1.35);
  float fireLight = exp(-length(fd) / 360.0) * flick;
  float winLight = exp(-length(p - vec2(1075.0, 330.0)) / 430.0) * uSkyLight * (1.0 - uCurtain * 0.85);
  float on = clamp(uLamp / 0.85, 0.0, 1.0);
  float core = exp(-pow(length(p - vec2(836.0, 128.0)) / 70.0, 2.0)) + exp(-pow(length(p - vec2(613.0, 500.0)) / 55.0, 2.0))
    + exp(-pow(length(p - vec2(817.0, 283.0)) / 40.0, 2.0)) + exp(-pow(length(p - vec2(891.0, 407.0)) / 35.0, 2.0))
    + exp(-pow(length(p - vec2(1247.0, 267.0)) / 45.0, 2.0));
  float ambient = 0.24 + 0.95 * fireLight + 0.55 * winLight;
  float k = mix(min(ambient, 1.0), 1.0, on);
  k *= mix(1.0, 0.45, (1.0 - on) * min(core, 1.0));
  col *= k;
  col = mix(col, col * vec3(0.86, 0.9, 1.08), (1.0 - on) * 0.6 * (1.0 - min(fireLight * 1.6, 1.0)));
  col += vec3(1.0, 0.55, 0.2) * fireLight * (flick - 0.86) * 0.09;
  col *= 1.0 + max(uLamp - 0.85, 0.0) * 0.9 * exp(-length(p - vec2(800.0, 420.0)) / 600.0);
  col += uFlash * 0.08;

  // Hover glow on a place.
  col *= 1.0 + uHoverOn * 0.1 * box(p, uHover, 24.0);

  // Soft vignette.
  vec2 vv = vUv - 0.5;
  col *= 1.0 - dot(vv, vv) * 0.55;
  gl_FragColor = vec4(col, 1.0);
}
`;
