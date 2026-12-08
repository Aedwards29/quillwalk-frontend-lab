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
uniform sampler2D uBack;
uniform sampler2D uObj;
uniform float uSharp;
uniform sampler2D uMaps;
uniform sampler2D uWinVid;
uniform sampler2D uFireVid;
uniform float uWinVidOn;
uniform float uFireVidOn;
uniform vec2 uWinVidAspect;
uniform vec2 uFireVidAspect;
uniform float uFireHue;
uniform vec4 uSpine[6];
uniform float uPull[6];
uniform float uFlip;
uniform float uQuill;
uniform float uSteam;
uniform float uDolly;
uniform float uReveal;
uniform float uSmear;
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
vec3 hue(vec3 c, float a) {
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * c; float h = atan(yiq.z, yiq.y) + a; float ch = length(yiq.yz);
  return max(toRGB * vec3(yiq.x, ch * cos(h), ch * sin(h)), 0.0);
}
vec2 rot(vec2 v, float a) { float c = cos(a); float s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
// Painting pixel -> UV inside a rect, covering it with media of the given aspect (w/h), bottom-anchored.
vec2 coverUv(vec2 p, vec4 r, vec2 aspect) {
  vec2 size = r.zw - r.xy; float ra = size.x / size.y; float ma = aspect.x / aspect.y;
  vec2 uv = (p - r.xy) / size;
  if (ma > ra) { uv.x = 0.5 + (uv.x - 0.5) * ra / ma; } else { uv.y = 1.0 - (1.0 - uv.y) * ma / ra; }
  return clamp(uv, 0.001, 0.999);
}
// The front layer is packed into blue outside the hearth box.
float hearthBox(vec2 p) { return step(1360.0, p.x) * step(p.x, 1512.0) * step(505.0, p.y) * step(p.y, 715.0); }
float front(vec2 p, float b) { return b * (1.0 - hearthBox(p)); }
// Depth of the bare room (no furniture): a box seen from the armchair, as in make-nook-maps.py.
float shellDepth(vec2 p) {
  vec2 vp = vec2(850.0, 440.0);
  float d = 1.0;
  d = max(d, (vp.x - p.x) / (vp.x - 500.0));
  d = max(d, (p.x - vp.x) / (1207.0 - vp.x));
  d = max(d, (p.y - vp.y) / (593.0 - vp.y));
  d = max(d, (vp.y - p.y) / (vp.y - 113.0));
  return clamp((d - 1.0) / 3.0, 0.0, 1.0);
}
vec3 art(vec2 px) { return texture2D(uArt, clamp(px / IMG, 0.0005, 0.9995)).rgb; }
// On big screens the painting is enlarged; a light unsharp mask keeps brushwork crisp instead of mushy.
vec3 artSharp(vec2 px) {
  vec3 c = art(px);
  if (uSharp < 0.01) return c;
  vec3 n = art(px + vec2(1.0, 0.0)) + art(px - vec2(1.0, 0.0)) + art(px + vec2(0.0, 1.0)) + art(px - vec2(0.0, 1.0));
  return max(c + uSharp * (c - n * 0.25), 0.0);
}
// Object masks, full size: r = ladder, g = books (x < 640) or hourglass, b = quill feather.
vec3 obj(vec2 px) { return texture2D(uObj, clamp(px / IMG, 0.0005, 0.9995)).rgb; }
vec3 plate(vec2 px) { return texture2D(uBack, clamp(px / IMG, 0.0005, 0.9995)).rgb; }

void main() {
  vec2 uv = uCenter + (vUv - 0.5) * uSize;

  // Depth parallax in two layers. The room slides by its own depth; the desk and the armchairs are a
  // separate cut-out layer in front (blue outside the hearth), so their edges stay crisp, and the room
  // they uncover comes from a painted-out copy of the scene.
  vec2 shift = uLook * vec2(0.02, 0.012);
  // Walking in: near things rush towards you faster than the far wall.
  vec2 dc = vec2(0.5, 0.64);   // the desk
  vec2 suvB = uv;
  for (int i = 0; i < 3; i++) {
    vec3 m = texture2D(uMaps, suvB).rgb;
    float d = mix(m.r, shellDepth(suvB * IMG), front(suvB * IMG, m.b));
    suvB = dc + (uv + shift * (d - 0.3) - dc) / (1.0 + uDolly * (0.5 + 0.45 * d));
  }
  vec2 suvF = uv;
  for (int i = 0; i < 3; i++) {
    float d = texture2D(uMaps, suvF).r;
    suvF = dc + (uv + shift * (d - 0.3) - dc) / (1.0 + uDolly * (0.5 + 0.45 * d));
  }
  float frontF = front(suvF * IMG, texture2D(uMaps, suvF).b);
  float inFront = step(0.5, frontF);
  // A soft seam between the layers (never a hard cut-out edge), blending the two across the mask's edge.
  float aF = smoothstep(0.25, 0.75, frontF);
  vec2 suv = mix(suvB, suvF, inFront);
  float plateB = smoothstep(0.01, 0.2, front(suvB * IMG, texture2D(uMaps, suvB).b));
  float behindFront = (1.0 - inFront) * plateB;
  vec3 otherLayer = inFront > 0.5 ? mix(art(suvB * IMG), plate(suvB * IMG), plateB) : art(suvF * IMG);
  vec2 p = suv * IMG;
  // A living painting: brushstrokes drift very gently, more in the view outside, and smear a little
  // while the view is moving (the walk in, or gliding to a place).
  {
    vec3 m0 = texture2D(uMaps, suv).rgb;
    float amp = 0.5 + 1.6 * m0.g + uSmear * 2.5;
    vec2 sp = p * vec2(0.018, 0.045);
    p += amp * vec2(noise(sp + vec2(uTime * 0.06, 0.0)) - 0.5, noise(sp.yx * 1.3 + vec2(5.0, uTime * 0.05)) - 0.5);
  }
  vec3 maps = texture2D(uMaps, suv).rgb;

  // Book spines slide out of the shelf towards the room. Only the book itself moves (its own outline,
  // never the slot's rectangle); the ladder and ivy stay in front, and the slot behind goes dark.
  float lift = 0.0; float gap = 0.0; float edge = 0.0; float usePlate = 0.0;
  vec3 here = obj(p);
  float ladderHere = here.r;
  for (int i = 0; i < 6; i++) {
    float a = uPull[i];
    if (a > 0.001) {
      vec4 r = uSpine[i]; vec2 c = (r.xy + r.zw) * 0.5; vec2 h = (r.zw - r.xy) * 0.5;
      vec2 o = a * vec2(h.x * 1.4 + 6.0, -2.0); float sc = 1.0 + a * 0.14;
      vec2 q = (p - c - o) / sc;
      float isBook = (abs(q.x) < h.x && abs(q.y) < h.y) ? obj(c + q).g : 0.0;
      if (isBook > 0.5 && ladderHere < 0.5) { p = c + q; lift = a; edge = smoothstep(h.x * 0.55, h.x, -q.x) * a; gap = 0.0; }
      else if (lift == 0.0 && abs(p.x - c.x) < h.x && abs(p.y - c.y) < h.y && here.g > 0.5 && ladderHere < 0.5) { gap = max(gap, a); }
    }
  }

  // The hourglass turns over: the glass itself, cut to its outline, with the desk and wall behind it.
  vec2 hc = vec2(947.0, 597.0);
  if (uFlip > 0.001 && abs(p.x - hc.x) < 45.0 && abs(p.y - hc.y) < 45.0) {
    vec2 q = rot(p - hc, -uFlip) + hc;
    float mine = obj(q).g; float was = here.g;
    if (mine > 0.5) p = q;
    else usePlate = max(usePlate, smoothstep(0.2, 0.6, was));
  }
  // The quill nods in its inkwell: the feather alone, the wall behind painted in.
  vec2 qb = vec2(694.0, 626.0);
  if (abs(uQuill) > 0.0005 && abs(p.x - 692.0) < 45.0 && p.y > 525.0 && p.y < 632.0) {
    vec2 q = rot(p - qb, -uQuill) + qb;
    float mine = obj(q).b; float was = here.b;
    if (mine > 0.5) p = q;
    else usePlate = max(usePlate, smoothstep(0.2, 0.6, was));
  }

  // Heat shimmer over the flames, rising.
  // Only the flames themselves move: the fire mask (blue inside the hearth box) minus the grate,
  // so the stone arch, the grate and the hearth floor stay perfectly still.
  float heat = maps.b * hearthBox(p);
  float rise = clamp((700.0 - p.y) / 140.0, 0.0, 1.0);
  vec2 wob = vec2(noise(vec2(p.x * 0.05, p.y * 0.04 + uTime * 3.2)) - 0.5, noise(vec2(p.x * 0.04 + 7.0, p.y * 0.05 + uTime * 4.1)) - 0.5);
  vec2 hp = p + heat * rise * wob * vec2(5.0, 9.0);
  p = hearthBox(hp) * texture2D(uMaps, hp / IMG).b > 0.5 ? hp : p;
  // The river glints.
  float river = box(p, vec4(1000.0, 385.0, 1150.0, 470.0), 18.0) * maps.g;
  p.x += river * sin(p.y * 0.9 + uTime * 1.6) * 0.7;

  vec3 col = mix(artSharp(p), plate(p), max(behindFront, usePlate));
  col = inFront > 0.5 ? mix(otherLayer, col, aF) : mix(col, otherLayer, aF);
  col *= 1.0 + lift * 0.12;
  col *= 1.0 - edge * 0.35;
  col *= 1.0 - gap * 0.72;
  float flick = 0.86 + 0.28 * noise(vec2(uTime * 5.0, 1.3)) + 0.08 * noise(vec2(uTime * 17.0, 4.0));
  col *= 1.0 + heat * smoothstep(0.35, 0.8, lum(col)) * (flick - 0.9) * 1.4;
  float flames = maps.b * hearthBox(p);
  if (uFireVidOn > 0.5) {
    vec3 fv = texture2D(uFireVid, coverUv(p, vec4(1372.0, 520.0, 1500.0, 700.0), uFireVidAspect)).rgb;
    col = mix(col, col * 0.3, flames * 0.85);
    col += hue(fv, uFireHue) * flames;
  } else if (abs(uFireHue) > 0.01) {
    col = mix(col, hue(col, uFireHue), flames * smoothstep(0.3, 0.7, lum(col)));
  }

  // Window: the hour, cloud, rain, snow, lightning.
  // Only the glass takes the sky's tint, never the painted frame around it (that showed as a box).
  float glass = box(p, vec4(997.0, 147.0, 1155.0, 500.0), 6.0) * smoothstep(0.15, 0.85, maps.g);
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
    if (uWinVidOn > 0.5) {
      // The world outside is far away, so it slides the opposite way to the room as you look around.
      vec2 wp = p - uLook * vec2(30.0, 14.0);
      vec3 vid = texture2D(uWinVid, coverUv(wp, vec4(985.0, 130.0, 1170.0, 510.0), uWinVidAspect)).rgb;
      float see = maps.g;
      w = mix(w, vid, see);
      w += see * uRain * smoothstep(0.93, 1.0, hash(floor(q))) * fract(q.y) * 0.2;
    }
    w += uFlash * 0.9;
    col = mix(col, w, glass);
  }

  // Curtains drawn across from both sides, cut from the painted velvet.
  float reach = uCurtain * 99.0;
  if (reach > 0.5 && p.y > 100.0 && p.y < 612.0) {
    // The leading hem gathers in soft folds rather than a ruled edge, and the drape fades in under
    // the valance and out at the sill instead of stopping at a straight line.
    float hem = 0.035 * sin(p.y * 0.07 + 1.3) + 0.02 * sin(p.y * 0.19);
    float lx = (p.x - 977.0) / reach;
    float rx = (1175.0 - p.x) / reach;
    float side = lx < rx ? lx : rx;
    float hemSide = side + hem * (1.0 - smoothstep(0.85, 1.0, uCurtain));
    float drop = smoothstep(100.0, 132.0, p.y) * (1.0 - smoothstep(590.0, 612.0, p.y));
    if (side > -0.04 && side < 1.05 && p.x > 962.0 && p.x < 1190.0) {
      float u = fract(clamp(side, 0.0, 1.0) * (1.0 + uCurtain * 1.4));
      // Straight velvet from below the valance, stretched to full drop; folds run vertically so it holds.
      vec3 v = art(vec2(930.0 + u * 52.0, 215.0 + (p.y - 112.0) / 490.0 * 105.0));
      v *= 0.8 + 0.25 * smoothstep(112.0, 200.0, p.y);
      v *= 0.82 + 0.3 * smoothstep(1.0, 0.75, side) * (1.0 - smoothstep(0.96, 1.0, side) * 0.5);
      v *= 1.0 - 0.45 * smoothstep(0.9, 1.0, side);
      // Behind whatever stands in front of the window (desk, globe, books).
      float behind = 1.0 - smoothstep(0.25, 0.75, front(p, maps.b));
      col = mix(col, v, drop * behind * smoothstep(-0.03, 0.03, side) * (1.0 - smoothstep(1.0, 1.03, hemSide)));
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

  // Steam rising from the tea.
  vec2 tp = p - vec2(667.0, 628.0);
  if (uSteam > 0.0 && tp.y < 0.0 && tp.y > -90.0 && abs(tp.x) < 40.0) {
    float hgt = -tp.y / 90.0;
    float sway = sin(hgt * 5.0 - uTime * 1.3) * 7.0 * hgt + (noise(vec2(hgt * 3.0, uTime * 0.4)) - 0.5) * 14.0 * hgt;
    float wisp = exp(-pow((tp.x - sway) / (5.0 + 10.0 * hgt), 2.0)) * smoothstep(0.0, 0.15, hgt) * (1.0 - hgt);
    wisp *= 0.55 + 0.45 * noise(vec2(tp.x * 0.15, tp.y * 0.08 + uTime * 1.6));
    col = mix(col, vec3(0.92, 0.88, 0.82), wisp * 0.22 * uSteam);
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
  col += hue(vec3(1.0, 0.55, 0.2), uFireHue) * fireLight * (flick - 0.86) * 0.09;
  col *= 1.0 + max(uLamp - 0.85, 0.0) * 0.9 * exp(-length(p - vec2(800.0, 420.0)) / 600.0);
  col += uFlash * 0.08;

  // Hover glow on a place.
  {
    vec2 hc2 = (uHover.xy + uHover.zw) * 0.5; vec2 hh = max((uHover.zw - uHover.xy) * 0.5, vec2(1.0));
    float e = length((p - hc2) / (hh * 1.15));
    col *= 1.0 + uHoverOn * 0.1 * (1.0 - smoothstep(0.55, 1.0, e));
  }

  // Painted reveal: the room arrives in strokes rather than a plain fade.
  if (uReveal < 0.999) {
    float stroke = fbm(vec2(vUv.x * 3.0 + vUv.y * 0.8, vUv.y * 14.0)) * 0.75 + vUv.y * 0.25;
    col = mix(vec3(0.03, 0.02, 0.04), col, smoothstep(stroke - 0.08, stroke + 0.08, uReveal * 1.25 - 0.1));
  }

  // Soft vignette.
  vec2 vv = vUv - 0.5;
  col *= 1.0 - dot(vv, vv) * 0.55;
  gl_FragColor = vec4(col, 1.0);
}
`;
