// Controllo leggero (senza caricare three.js): il dispositivo sa disegnare in 3D?
let risposta: boolean | null = null;
export function supporta3D(): boolean {
  if (risposta != null) return risposta;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    risposta = !!gl && !!gl.getShaderPrecisionFormat?.(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    // libera subito il contesto di prova: i dispositivi ne permettono pochi
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { risposta = false; }
  return risposta;
}
/** Se il 3D si rompe una volta, da lì in poi si usano i disegni. */
export function disattiva3D() { risposta = false; }
