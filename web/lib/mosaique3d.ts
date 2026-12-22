import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Texture, Vector2, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { borne, dansChapitre, lisse, part } from "./defilement";
import { charger } from "./images";
import motif from "./motif.json";
import { mosaique } from "./mosaique";
import { pluie, poser } from "./son";

const FOV = 32, DISTANCE = 12, DEMI_H = DISTANCE * Math.tan((FOV * Math.PI) / 360);
const DUREE_ONDE = 1.18;

/* Repère du panneau : carré de côté 1 centré en 0, face visible en z = 0. */
const VERT = /* glsl */ `
attribute vec2 aCentre; attribute vec4 aHasard; attribute vec3 aCouleur; attribute float aFlanc;
uniform sampler2D uA, uB; uniform vec2 uC, uDemi, uO, uPtr, uIncl;
uniform float uS, uTemps, uNaitre, uMont, uPort, uNet, uFuite, uT, uForce;
varying vec2 vUv; varying vec3 vMonde, vTeinte; varying float vNet, vFlanc, vPort, vB;
mat3 tourne(vec3 a, float t){ float c=cos(t), s=sin(t), o=1.-c; a=normalize(a);
  return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
void main(){
  vec4 h = aHasard; vec3 q = h.xyz-.5;
  float loin = length(aCentre)*1.414;
  // chaque étape part du centre et gagne les bords, avec un peu de hasard
  float m = clamp(uMont*1.9-(loin*.55+h.x*.35), 0., 1.);
  float fuite = clamp(uFuite*1.9-(1.-loin)*.4-h.y*.5, 0., 1.);
  float e = m*m*(3.-2.*m)*(1.-fuite*fuite*(3.-2.*fuite));
  float port = clamp(uPort*3.1-(loin*1.75+h.y*.35), 0., 1.);
  float net = clamp(uNet*1.7-(loin*.35+h.z*.35), 0., 1.); net = net*net*(3.-2.*net);
  // l'onde : la tesselle se soulève, fait un tour et revient avec la nouvelle image
  vec2 dq = aCentre-uO; float f = uT*1.9-length(dq);
  float a = smoothstep(0., .6, f), saut = sin(a*3.14159), ouvre = smoothstep(-.16, .06, f)*(1.-smoothstep(.5, .78, f));
  vec2 dp = aCentre-uPtr; float l = exp(-dot(dp,dp)*70.)*uForce;
  net *= (1.-ouvre)*(1.-smoothstep(.02,.3,l));
  float vire = sin(port*3.14159);

  vec3 p = position; p.xy *= mix(.955, 1.006, net);
  vUv = aCentre+p.xy+.5;
  p = tourne(vec3(q.y,q.x,0.)+.001, .11*h.w*(1.-net))*p;
  p = tourne(vec3(-aCentre.y,aCentre.x,0.)+vec3(.0003,.0002,0.), port*6.28318*step(.0001,1.-port))*p;
  p = tourne(vec3(-dq.y,dq.x,0.)+vec3(.0003,.0002,0.), a*6.28318*step(a,.9999))*p;
  p = tourne(vec3(-dp.y,dp.x,0.)+vec3(.0003,.0002,0.), l*.55)*p;
  p = tourne(vec3(q.x,q.y,q.z*.6)+.001, (1.-e)*(4.+h.w*7.+uTemps*(.25+.5*h.y)))*p;
  p *= uS*(1.+(1.-e)*(.1+2.5*h.w*h.w*h.w))*(1.+.12*vire);

  vec3 pose = vec3(aCentre*uS, uS*(l*.075+saut*.09+vire*.12));
  // sur sa base, le panneau s'incline avec la souris tant que l'image n'est pas nette
  mat3 I = tourne(vec3(-uIncl.y,uIncl.x,0.)+.0001, length(uIncl)*(1.-uNet)); pose = I*pose; p = mix(p, I*p, e);
  float th = h.x*6.28318+uTemps*(.05+.07*h.y), n = clamp(uNaitre*1.5-h.z*.5, 0., 1.); n = 1.-pow(1.-n, 3.);
  vec3 nuage = vec3(cos(th)*uDemi.x*(.66+.5*h.y), sin(th)*uDemi.y*(.74+.5*h.y), mix(-3., 3.2, h.w));
  nuage.xy *= .1+.9*n;
  // trajectoire en spirale entre le nuage et la place
  float sp = (1.-e)*e*3.2; vec3 c = mix(nuage, pose, e); c.xy = mat2(cos(sp),sin(sp),-sin(sp),cos(sp))*c.xy; c.z += e*(1.-e)*2.6;
  p *= n*(1.-smoothstep(.35, .95, uFuite));
  vec3 monde = c+p+vec3(uC,0.); vMonde = monde;
  vec2 uv = clamp(aCentre+.5, .01, .99); vB = step(.5, a);
  vec3 im = mix(textureLod(uA, uv, 3.2).rgb, textureLod(uB, uv, 3.2).rgb, vB);
  vTeinte = mix(aCouleur, pow(im, vec3(2.2)), smoothstep(.4,.6,port));
  vNet = net; vFlanc = aFlanc; vPort = port;
  gl_Position = projectionMatrix*viewMatrix*vec4(monde,1.);
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uA, uB; uniform float uTemps, uRayon, uForce, uS; uniform vec2 uPtr, uC;
varying vec2 vUv; varying vec3 vMonde, vTeinte; varying float vNet, vFlanc, vPort, vB;
void main(){
  // le panneau est découpé au carré, angles arrondis comme le cadre
  vec2 b = abs(vUv-.5)-.5+uRayon; float d = length(max(b,0.))+min(max(b.x,b.y),0.)-uRayon;
  float alpha = clamp(.5-d/max(fwidth(d),1e-5), 0., 1.); if(alpha<.02) discard;
  vec3 n = normalize(cross(dFdx(vMonde), dFdy(vMonde))); vec3 v = normalize(cameraPosition-vMonde); if(dot(n,v)<0.) n=-n;
  vec3 soleil = normalize(vec3(-.35,.6,1.));
  vec3 lampe = mix(vec3(sin(uTemps*.45)*4.5, 1.8, 2.6), vec3(uC+uPtr*uS, 1.6), uForce)-vMonde; float portee = 1./(1.+dot(lampe,lampe)*.12); lampe = normalize(lampe);
  vec3 image = mix(texture2D(uA,vUv).rgb, texture2D(uB,vUv).rgb, vB);
  vec3 base = mix(vTeinte, pow(image,vec3(2.2)), smoothstep(.1,.9,vNet)*step(.5,vPort));
  base = mix(base, mix(vec3(.62,.36,.24), vTeinte*.55, .45), vFlanc);
  vec3 col = base*(.62+.44*max(dot(n,soleil),0.)+.3*portee*max(dot(n,lampe),0.));
  col += (1.-vFlanc)*(pow(max(dot(reflect(-soleil,n),v),0.),70.)*.3+pow(max(dot(reflect(-lampe,n),v),0.),36.)*.75*portee);
  gl_FragColor = vec4(mix(pow(col,vec3(1./2.2)), image, vNet*(1.-vFlanc)), alpha);
}`;

const lin = (h: string) => new Color(h);
const C = { blanc: lin("#f3f7f5"), ivoire: lin("#e3ece9"), cobalt: lin("#1f49c4"), nuit: lin("#0b1440"), turquoise: lin("#3fb8b4"), vert: lin("#0d8f6b"), miel: lin("#f0a828") };

function construire(cellules: number) {
  const pos: number[] = [], cen: number[] = [], has: number[] = [], cou: number[] = [], fla: number[] = [];
  let s = 977, n = 0; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const u = 1 / (cellules * motif.maille), k = Math.ceil(cellules / 2) + 1, ep = 0.0055;
  for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const t of motif.tesselles) {
    const x = (i * motif.maille + t.c[0]) * u, y = (j * motif.maille + t.c[1]) * u, P = t.p.map(([a, b]) => [a * u, b * u]);
    if (Math.min(...P.map(([a]) => Math.abs(x + a))) > 0.5 || Math.min(...P.map(([, b]) => Math.abs(y + b))) > 0.5) continue;
    const pair = (i + j) % 2 === 0, h = [rnd(), rnd(), rnd(), rnd()];
    const c = t.t === "petale" ? (rnd() > 0.5 ? C.blanc : C.ivoire) : t.t === "pointe" ? (pair ? C.cobalt : C.turquoise) : t.t === "centre" ? (pair ? C.miel : C.vert) : t.t === "eclat" ? C.nuit : pair ? C.vert : C.miel;
    const tri = (v: number[][], flanc: number) => { for (const q of v) { pos.push(q[0], q[1], q[2]); cen.push(x, y); has.push(...h); cou.push(c.r, c.g, c.b); fla.push(flanc); } };
    P.forEach((a, m) => { const b = P[(m + 1) % P.length]; tri([[0, 0, 0], [a[0], a[1], 0], [b[0], b[1], 0]], 0); const A = [a[0], a[1], 0], B = [b[0], b[1], 0], A2 = [a[0], a[1], -ep], B2 = [b[0], b[1], -ep]; tri([A, A2, B2], 1); tri([A, B2, B], 1); });
    n++;
  }
  const g = new BufferGeometry();
  for (const [nom, d, m] of [["position", pos, 3], ["aCentre", cen, 2], ["aHasard", has, 4], ["aCouleur", cou, 3], ["aFlanc", fla, 1]] as const) g.setAttribute(nom, new BufferAttribute(new Float32Array(d), m));
  return { g, n };
}

/** Le panneau qui naît du bruit, devient l'image, puis se range dans le cadre de l'atelier. */
export function creerMosaique(rendu: WebGLRenderer, etroit: boolean) {
  const { g, n } = construire(etroit ? 10 : 13);
  const vide = new DataTexture(new Uint8Array([23, 36, 76, 255]), 1, 1); vide.needsUpdate = true;
  const u = {
    uA: { value: vide as Texture }, uB: { value: vide as Texture }, uC: { value: new Vector2() }, uDemi: { value: new Vector2(6, 3.4) }, uO: { value: new Vector2() }, uPtr: { value: new Vector2(9, 9) }, uIncl: { value: new Vector2() },
    uS: { value: 1 }, uTemps: { value: 0 }, uNaitre: { value: 0 }, uMont: { value: 0 }, uPort: { value: 0 }, uNet: { value: 0 }, uFuite: { value: 0 }, uT: { value: -1 }, uForce: { value: 0 }, uRayon: { value: 0.04 },
  };
  const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: DoubleSide, alphaToCoverage: true });
  const scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 0.1, 60), mur = new Mesh(g, mat); mur.frustumCulled = false; scene.add(mur); cam.position.z = DISTANCE;
  const html = document.documentElement, vue = document.querySelector<HTMLElement>("#atelier .vue")!;

  const textures = new Map<string, Texture>();
  const texture = async (src: string) => {
    let t = textures.get(src);
    if (!t) { t = new Texture(await charger(src)); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; textures.set(src, t); rendu.initTexture(t); }
    return t;
  };

  // premier dessin hors écran, pour que l'arrivée du chapitre ne provoque aucun accroc
  const chauffer = window.setTimeout(() => { if (vive) return; rendu.compile(scene, cam); const t = rendu.getRenderTarget(), c = new WebGLRenderTarget(4, 4); rendu.setRenderTarget(c); rendu.render(scene, cam); rendu.setRenderTarget(t); c.dispose(); }, 2600);
  let vive = false, demande = 0, force = 0, places = 0, dehors = true;
  const eveiller = (v: boolean) => { if (v !== vive) { vive = v; html.classList.toggle("mosaique-vive", v); } };
  const finir = () => { u.uA.value = u.uB.value; u.uT.value = -1; };
  const onde = (x: number, y: number) => { u.uO.value.set(x, y); u.uT.value = 0; eveiller(true); pluie(26, 0.95, 0.17); };
  const montrer = async (src: string, doux: boolean) => {
    const k = ++demande;
    if (!dehors) eveiller(true); // l'ancienne image reste affichée pendant le chargement
    const t = await texture(src).catch(() => null);
    if (!t || k !== demande) return;
    if (u.uT.value >= 0) finir();
    if (t === u.uB.value) return;
    u.uB.value = t;
    if (!doux || dehors || u.uA.value === vide) { finir(); return; }
    const p = u.uPtr.value; if (force > 0.5) onde(p.x, p.y); else onde(Math.random() - 0.5, Math.random() - 0.5);
  };
  mosaique.moteur = { montrer };
  if (mosaique.image) void montrer(mosaique.image, false);

  let dedans = false; const souris = new Vector2();
  const lire = (e: PointerEvent) => { const r = vue.getBoundingClientRect(); return [(e.clientX - r.left) / r.width - 0.5, 0.5 - (e.clientY - r.top) / r.height] as const; };
  const bouger = (e: PointerEvent) => {
    souris.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    const [x, y] = lire(e); dedans = e.pointerType === "mouse" && Math.abs(x) < 0.5 && Math.abs(y) < 0.5 && vue.contains(e.target as Node);
    if (dedans) { if (force < 0.02) u.uPtr.value.set(x, y); cible.set(x, y); }
  };
  const cible = new Vector2(9, 9);
  const toucher = (e: MouseEvent) => { if (u.uT.value < 0) { const [x, y] = lire(e as PointerEvent); onde(x, y); } };
  addEventListener("pointermove", bouger, { passive: true }); vue.addEventListener("click", toucher);

  const vers = (x: { value: number }, but: number, k: number) => { x.value = Math.abs(but - x.value) < 0.002 ? but : x.value + (but - x.value) * k; };

  return {
    n,
    dessiner(dt: number) {
      const W = innerWidth, H = innerHeight, a = part("naissance"), b = part("resultats");
      dehors = a < 0.22 || b >= 0.98;
      if (dehors) { eveiller(false); force = 0; if (a < 0.22) u.uMont.value = u.uPort.value = u.uNet.value = places = 0; if (u.uT.value >= 0) finir(); return; }
      const q = borne(dansChapitre("naissance") / (dansChapitre("naissance") - dansChapitre("atelier") - H)), p = part("atelier"), k = 1 - Math.exp(-dt * 13);
      u.uTemps.value += dt;
      u.uNaitre.value = lisse(0.26, 1, a);
      vers(u.uMont, borne((q - 0.05) / 0.36), k); vers(u.uPort, borne((q - 0.55) / 0.24), k); vers(u.uNet, borne((q - 0.77) / 0.19), k);
      u.uFuite.value = lisse(0.02, 0.85, b);
      if (u.uT.value >= 0) { u.uT.value += dt; if (u.uT.value > DUREE_ONDE) finir(); }
      force += ((dedans && p > 0.98 && b < 0.004 ? 1 : 0) - force) * (1 - Math.exp(-dt * 7)); if (force < 0.004 && !dedans) force = 0;
      u.uForce.value = force; u.uPtr.value.lerp(cible, 1 - Math.exp(-dt * 16));
      u.uIncl.value.lerp(souris.clone().multiplyScalar(0.22), 1 - Math.exp(-dt * 4));
      const m = u.uMont.value * (1 - u.uFuite.value); if (m > places) poser((m - places) * n); places = m;

      // image nette et immobile : l'image de la page prend le relais, au pixel près
      const repos = p >= 0.998 && b < 0.004 && u.uT.value < 0 && force === 0 && u.uNet.value === 1;
      eveiller(!repos);
      if (repos) return;
      const r = vue.getBoundingClientRect(), g0 = Math.min(H * 0.7, W * 0.88), v = lisse(0.03, 0.7, p);
      const cote = g0 + (r.width - g0) * v, cx = W / 2 + (r.left + r.width / 2 - W / 2) * v, cy = H * 0.455 + (r.top + r.height / 2 - H * 0.455) * v;
      const px = (2 * DEMI_H) / H;
      u.uS.value = cote * px; u.uC.value.set((cx - W / 2) * px, (H / 2 - cy) * px); u.uRayon.value = 24 / cote; u.uDemi.value.set((DEMI_H * W) / H, DEMI_H);
      if (cam.aspect !== W / H) { cam.aspect = W / H; cam.updateProjectionMatrix(); }
      rendu.autoClear = false; rendu.clearDepth(); rendu.render(scene, cam); rendu.autoClear = true;
    },
    detruire() {
      if (mosaique.moteur?.montrer === montrer) mosaique.moteur = null;
      clearTimeout(chauffer); eveiller(false); removeEventListener("pointermove", bouger); vue.removeEventListener("click", toucher);
      textures.forEach((t) => t.dispose()); vide.dispose(); g.dispose(); mat.dispose();
    },
  };
}
