/** True when a WebGL2 context can be created. Cached; never throws. */
let cached: boolean | null = null;
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    cached = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { cached = false; }
  return cached;
}

/**
 * True when WebGL is drawn on the CPU (SwiftShader, llvmpipe, Microsoft Basic Render). Continuous
 * animation there starves the page of time for input, so the room renders on demand instead.
 */
let software: boolean | null = null;
export function isSoftwareRenderer(): boolean {
  if (software !== null) return software;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    // Browsers that retire the debug extension report the real renderer as RENDERER itself.
    const name = gl ? `${ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''} ${String(gl.getParameter(gl.RENDERER))}` : '';
    software = /swiftshader|llvmpipe|software|basic render/i.test(name);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { software = false; }
  return software;
}
