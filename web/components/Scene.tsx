"use client";
import { useEffect, useRef, useState } from "react";

const FRAG = `precision mediump float; varying vec2 v; uniform sampler2D a,b; uniform float t; uniform vec2 o;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){ const float N=9.; vec2 g=v*N, c=floor(g), f=abs(fract(g)-.5);
  // étoile à huit branches : union de deux carrés
  float s=min(max(f.x,f.y),(f.x+f.y)*.7071);
  float d=distance((c+.5)/N,o)*.62+h(c)*.2;
  float r=clamp((t*1.75-d)/.55,0.,1.)*.56;
  vec4 A=texture2D(a,v), B=texture2D(b,v);
  float m=smoothstep(r,r-.02,s); float bord=(smoothstep(r-.055,r-.03,s)-smoothstep(r-.03,r,s))*step(.001,r)*step(r,.55);
  gl_FragColor=vec4(mix(A,B,m).rgb+bord*.55,1.); }`;

type Moteur = { montrer: (src: string, doux: boolean) => void; fin: () => void };

const cache = new Map<string, Promise<HTMLImageElement>>();
export function charger(src: string) {
  let p = cache.get(src);
  if (!p) {
    p = new Promise((ok, non) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = non; i.src = src; });
    cache.set(src, p);
    p.catch(() => cache.delete(src));
  }
  return p;
}

function moteur(cv: HTMLCanvasElement, rapide: () => boolean): Moteur | null {
  const gl = cv.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0.,1.);}"], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  const tex = [0, 1].map((i) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  });
  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u("a"), 0); gl.uniform1i(u("b"), 1);
  const ut = u("t"), uo = u("o");
  const poser = (i: number, im: TexImageSource) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); };
  const peindre = (t: number) => { gl.uniform1f(ut, t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  let courante: HTMLImageElement | null = null, id = 0, demande = 0;
  return {
    async montrer(src, doux) {
      const n = ++demande;
      const im = await charger(src).catch(() => null);
      if (!im || n !== demande || im === courante) return;
      cancelAnimationFrame(id);
      const depart = courante; courante = im;
      if (!depart || !doux) { poser(0, im); poser(1, im); peindre(1); return; }
      poser(0, depart); poser(1, im);
      gl.uniform2f(uo, Math.random(), Math.random());
      const t0 = performance.now(), duree = rapide() ? 1 : 820;
      const pas = (ms: number) => { const t = Math.min(1, (ms - t0) / duree); peindre(t * (2 - t)); if (t < 1) id = requestAnimationFrame(pas); };
      id = requestAnimationFrame(pas);
    },
    fin() { cancelAnimationFrame(id); demande = -1; },
  };
}

/** Image dont le changement se propage par étoiles à huit branches. */
export default function Scene({ src, alt, doux = true }: { src: string; alt: string; doux?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null), m = useRef<Moteur | null>(null);
  const [repli, setRepli] = useState(false);
  useEffect(() => {
    m.current = moteur(cv.current!, () => matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!m.current) setRepli(true);
    return () => m.current?.fin();
  }, []);
  useEffect(() => { m.current?.montrer(src, doux); }, [src, doux]);
  // eslint-disable-next-line @next/next/no-img-element
  return repli ? <img className="scene" src={src} alt={alt} /> : <canvas ref={cv} className="scene" width={768} height={768} role="img" aria-label={alt} />;
}
