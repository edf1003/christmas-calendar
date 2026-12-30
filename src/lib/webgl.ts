/** Lo justo de WebGL2 para capas de luz: programa compilado y mezcla aditiva sobre la página. */
export function programa(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const p = gl.createProgram()!;
  for (const [tipo, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn('WebGL', gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}

/** El lienzo escribe luz con alfa 0: se suma a lo que haya detrás en vez de taparlo. */
export function capaDeLuz(c: HTMLCanvasElement) {
  const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  return gl;
}

/** Ajusta el lienzo a su caja. Devuelve sus medidas en px de CSS y el factor de píxel. */
export function medidas(c: HTMLCanvasElement, max = 2) {
  const k = Math.min(max, window.devicePixelRatio || 1);
  const m = { W: 1, H: 1, k };
  const medir = () => {
    m.W = c.clientWidth || 1;
    m.H = c.clientHeight || 1;
    c.width = Math.round(m.W * k);
    c.height = Math.round(m.H * k);
  };
  medir();
  const ro = new ResizeObserver(medir);
  ro.observe(c);
  return { m, parar: () => ro.disconnect() };
}
