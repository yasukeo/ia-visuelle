"use client";
import { useEffect, useRef } from "react";
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, PerspectiveCamera, Plane, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from "three";
import { borne, lisse } from "@/lib/defilement";
import motif from "@/lib/motif.json";
import { creerMosaique } from "@/lib/mosaique3d";
import { pluie, poser } from "@/lib/son";

const ECHELLE = 0.5; // taille d'une maille dans la scène
const EPAISSEUR = 0.085;
const FOV = 32;
const DISTANCE = 12;

const VERT = /* glsl */ `
attribute vec2 aCentre; attribute vec4 aHasard; attribute vec3 aCouleur; attribute float aSeuil; attribute float aLibre; attribute float aFlanc; attribute float aVoyage;
uniform float uVoyage, uDefile, uFini, uRonde; uniform vec2 uDemi;
uniform float uPose, uTemps, uForce, uPaysage; uniform vec2 uSouris; uniform vec3 uOndes[3];
varying vec3 vNormale, vCouleur, vMonde; varying float vFlanc, vHasard;
mat3 tourne(vec3 a, float t){ float c=cos(t), s=sin(t), o=1.-c; a=normalize(a);
  return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
void main(){
  float t = clamp(uPose*2.3 - aSeuil*1.3, 0., 1.);
  float e = 1. - pow(1.-t, 4.);
  float libre = aLibre*(1.-uFini);
  float desordre = max(1.-e, libre*(.5+.12*sin(uTemps*.5+aHasard.x*20.)));
  vec3 h = aHasard.xyz-.5;
  vec3 axe = vec3(h.x, h.y, h.z*.6)+.001;
  mat3 R = tourne(axe, desordre*(5.+aHasard.w*6.) + (1.-e)*(uTemps*.35+uDefile*.22));
  vec3 p = position, n = normal;
  // relief de pose : chaque tesselle est posée à la main, jamais tout à fait à plat
  mat3 M = tourne(vec3(h.y, h.x, 0.)+.001, .05*aHasard.w);
  p = R*M*p; n = R*M*n;
  vec3 c = vec3(aCentre, 0.);
  c += (1.-e)*vec3(h.x*7.+2.6*uPaysage, h.y*7.+2.6*(1.-uPaysage), 1.+aHasard.w*4.5) + (1.-e)*.35*vec3(sin(uTemps*.6+aHasard.x*30.), cos(uTemps*.5+aHasard.y*30.), 0.);
  c += libre*e*vec3(h.x*.5, h.y*.8 + .08*sin(uTemps*.7+aHasard.z*12.), .35+aHasard.w*.9);
  // la main qui passe soulève les tesselles
  vec2 d = aCentre-uSouris; float l = exp(-dot(d,d)*1.3)*uForce*e;
  mat3 S = tourne(vec3(-d.y, d.x, 0.)+.0001, l*.42);
  p = S*p; n = S*n; c.z += l*.5; c.xy += normalize(d+.0001)*l*.025;
  // un clic : l'onde avance, chaque tesselle fait un tour complet sur son passage
  for(int k=0;k<3;k++){ vec3 o=uOndes[k]; if(o.z<0.) continue;
    vec2 q=aCentre-o.xy; float r=length(q), f=o.z*5.2-r;
    float a=smoothstep(-.1,1.15,f)*6.28318, w=exp(-pow((f-.5)*1.7,2.))*exp(-r*.09);
    mat3 O=tourne(vec3(-q.y,q.x,0.)+.0001, a); p=O*p; n=O*n; c.z+=w*.75; }
  // entre l'accueil et la fin, quelques tesselles descendent le long des bords ; les autres s'effacent
  float loin = smoothstep(.15, .95, uVoyage);
  float cote = aHasard.z>.5 ? 1. : -1., vite = .35+.65*aHasard.w;
  float tour = uDemi.y*2.5;
  vec3 bord = vec3(cote*uDemi.x*(.965+.09*aHasard.x)+.08*sin(uTemps*.5+aHasard.y*20.), mod(aHasard.y*tour+uDefile*vite+uTemps*.05, tour)-tour*.5, .1+aHasard.x*.5);
  // aVoyage vaut le rang de la tesselle dans la ronde (0 : elle ne voyage pas)
  float va = step(.0001, aVoyage), th = aVoyage*6.28318, tq = th+.785398;
  float rho = max(1./max(abs(cos(th)),abs(sin(th))), 1./max(abs(cos(tq)),abs(sin(tq))))*min(uDemi.x,uDemi.y)*.5;
  float tr = th+uDefile*.16+uRonde*.6;
  float ronde = smoothstep(0., 1., clamp(uRonde*1.5-aHasard.x*.5, 0., 1.));
  bord = mix(bord, vec3(cos(tr)*rho, sin(tr)*rho, .3+aHasard.x*.4), ronde);
  c = mix(c, bord, loin*va);
  p *= mix(1.-smoothstep(.25,.85,uVoyage), mix(1.,.8,loin)*mix(1.-loin,1.,max(uPaysage,ronde)), va);
  vec3 m = c+p; vMonde = m; vNormale = n; vCouleur = aCouleur; vFlanc = aFlanc; vHasard = aHasard.w;
  gl_Position = projectionMatrix*viewMatrix*vec4(m,1.);
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uSouris; uniform float uForce, uTemps;
varying vec3 vNormale, vCouleur, vMonde; varying float vFlanc, vHasard;
void main(){
  vec3 n = normalize(vNormale); if(!gl_FrontFacing) n=-n;
  vec3 v = normalize(cameraPosition-vMonde);
  vec3 soleil = normalize(vec3(-.35,.75,.9));
  // balayage lent de lumière sur l'émail
  vec3 lampe = vec3(uSouris*uForce + (1.-uForce)*vec2(sin(uTemps*.32)*6., 1.6), 2.4)-vMonde;
  float portee = 1./(1.+dot(lampe,lampe)*.10); lampe = normalize(lampe);
  float dif = .60+.48*max(dot(n,soleil),0.);
  vec3 argile = vec3(.62,.36,.24);
  vec3 base = mix(vCouleur*(.93+.14*vHasard), argile, vFlanc);
  float brillant = (1.-vFlanc)*(pow(max(dot(reflect(-soleil,n),v),0.),60.)*.45 + pow(max(dot(reflect(-lampe,n),v),0.),38.)*1.0*portee);
  float bord = pow(1.-max(dot(n,v),0.),3.)*.18*(1.-vFlanc);
  vec3 col = base*(dif+.30*portee*max(dot(n,lampe),0.)) + brillant + bord;
  gl_FragColor = vec4(pow(col, vec3(1./2.2)), 1.);
}`;

const lin = (hex: string) => new Color(hex); // three convertit en linéaire
const C = {
  blanc: lin("#f3f7f5"), ivoire: lin("#e3ece9"), cobalt: lin("#1f49c4"), nuit: lin("#0b1440"),
  turquoise: lin("#3fb8b4"), vert: lin("#0d8f6b"), miel: lin("#f0a828"),
};

function alea(graine: number) {
  let s = graine;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Construit toutes les tesselles dans une seule géométrie : un seul appel de dessin. */
function construire(largeur: number, hauteur: number) {
  const voy: number[] = [], pos: number[] = [], nor: number[] = [], cen: number[] = [], has: number[] = [], cou: number[] = [], seu: number[] = [], lib: number[] = [], fla: number[] = [];
  const rnd = alea(4242);
  const L = motif.maille * ECHELLE;
  const paysage = largeur / hauteur > 0.95;
  const nx = Math.ceil(largeur / L / 2) + 2, ny = Math.ceil(hauteur / L / 2) + 2;
  // le mur n'est pas fini : le texte occupe la partie encore nue
  const front = paysage ? largeur * 0.035 : hauteur * 0.13;
  let n = 0, voyageuses = 0;
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) {
    const pair = (i + j) % 2 === 0;
    for (const t of motif.tesselles) {
      const x = (i * motif.maille + t.c[0]) * ECHELLE, y = (j * motif.maille + t.c[1]) * ECHELLE;
      const avance = (paysage ? x + y * 0.28 : y) - front + Math.sin((paysage ? y : x) * 1.7) * 0.35;
      let libre = 0;
      if (avance < 0) {
        const r = rnd();
        if (avance < -1.25 || r > 0.5 * Math.exp(avance * 1.3)) continue;
        libre = 1;
      }
      const couleur = t.t === "petale" ? (rnd() > 0.5 ? C.blanc : C.ivoire)
        : t.t === "pointe" ? (pair ? C.cobalt : C.turquoise)
        : t.t === "centre" ? (pair ? C.miel : C.vert)
        : t.t === "eclat" ? C.nuit : (pair ? C.vert : C.miel);
      const h = [rnd(), rnd(), rnd(), rnd()];
      const seuil = Math.min(1, Math.max(0, 1 - avance / (paysage ? largeur * 0.62 : hauteur * 0.62)) * 0.75 + rnd() * 0.25);
      const joint = t.t === "eclat" ? 0.86 : 0.965, haut = joint - (t.t === "eclat" ? 0.12 : 0.045);
      const P = t.p.map(([a, b]) => [a * ECHELLE, b * ECHELLE]);
      const voyage = !libre && t.t !== "eclat" && rnd() < 0.026 ? ++voyageuses : 0;
      const pousser = (v: number[][], no: number[], flanc: number) => {
        for (const s of v) {
          pos.push(s[0], s[1], s[2]); nor.push(no[0], no[1], no[2]); cen.push(x, y); has.push(...h);
          cou.push(couleur.r, couleur.g, couleur.b); seu.push(seuil); lib.push(libre); fla.push(flanc); voy.push(voyage);
        }
      };
      for (let k = 0; k < P.length; k++) {
        const a = P[k], b = P[(k + 1) % P.length];
        const A = [a[0] * haut, a[1] * haut, EPAISSEUR], B = [b[0] * haut, b[1] * haut, EPAISSEUR];
        const A2 = [a[0] * joint, a[1] * joint, EPAISSEUR * 0.78], B2 = [b[0] * joint, b[1] * joint, EPAISSEUR * 0.78];
        const A3 = [a[0] * joint * 0.95, a[1] * joint * 0.95, 0], B3 = [b[0] * joint * 0.95, b[1] * joint * 0.95, 0];
        const ex = b[1] - a[1], ey = a[0] - b[0], q = Math.hypot(ex, ey) || 1, o = [ex / q, ey / q];
        pousser([[0, 0, EPAISSEUR], A, B], [0, 0, 1], 0);
        const biseau = [o[0] * 0.62, o[1] * 0.62, 0.78];
        pousser([A, A2, B2], biseau, 0); pousser([A, B2, B], biseau, 0);
        pousser([A2, A3, B3], [o[0], o[1], 0], 1); pousser([A2, B3, B2], [o[0], o[1], 0], 1);
        pousser([[0, 0, 0], B3, A3], [0, 0, -1], 1);
      }
      n++;
    }
  }
  for (let i = 0; i < voy.length; i++) voy[i] /= voyageuses;
  const g = new BufferGeometry();
  const att = (nom: string, d: number[], k: number) => g.setAttribute(nom, new BufferAttribute(new Float32Array(d), k));
  att("position", pos, 3); att("normal", nor, 3); att("aCentre", cen, 2); att("aHasard", has, 4); att("aCouleur", cou, 3);
  att("aSeuil", seu, 1); att("aLibre", lib, 1); att("aFlanc", fla, 1); att("aVoyage", voy, 1);
  return { g, n };
}

export default function MurZellige() {
  const boite = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = boite.current!;
    let rendu: WebGLRenderer;
    try { rendu = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { document.documentElement.classList.add("sans-mosaique"); return; }
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    rendu.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    el.appendChild(rendu.domElement);
    const scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 0.1, 60);
    const uniforms = { uPose: { value: calme ? 1 : 0 }, uTemps: { value: 0 }, uForce: { value: 0 }, uPaysage: { value: 1 }, uVoyage: { value: 0 }, uDefile: { value: 0 }, uFini: { value: 0 }, uRonde: { value: 0 }, uDemi: { value: new Vector2(6, 3.4) }, uOndes: { value: [new Vector3(0, 0, -1), new Vector3(0, 0, -1), new Vector3(0, 0, -1)] }, uSouris: { value: new Vector2(3, 0) } };
    const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, side: DoubleSide });
    let mur: Mesh | null = null, ratio = 0, tesselles = 0, posees = 0;
    const mosaique = calme ? null : creerMosaique(rendu, innerWidth < 760);

    const dessiner = () => rendu.render(scene, cam);
    const tailler = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      rendu.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      if (Math.abs(w / h - ratio) > 0.04) {
        ratio = w / h;
        uniforms.uPaysage.value = ratio > 0.95 ? 1 : 0;
        const H = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
        uniforms.uDemi.value.set((H * ratio) / 2, H / 2);
        if (mur) { mur.geometry.dispose(); scene.remove(mur); }
        const { g, n } = construire(H * ratio * 1.12, H * 1.2);
        el.dataset.tesselles = String(n); tesselles = n;
        mur = new Mesh(g, mat); mur.frustumCulled = false; scene.add(mur);
      }
      dessiner();
    };

    // caméra et souris amorties
    const cible = new Vector2(), regard = new Vector2(), ptr = new Vector2(), sol = new Plane(new Vector3(0, 0, 1), 0), ray = new Raycaster(), pt = new Vector3();
    let force = 0;
    const bouger = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      force = Math.abs(ptr.y) <= 1 ? 1 : 0; cible.copy(ptr);
    };
    let tour = 0, saluee = false, achevee = false;
    const onde = (x: number, y: number) => { uniforms.uOndes.value[tour++ % 3].set(x, y, 0); pluie(34, 1.5, 0.17, x / 7); };
    const toucher = (e: PointerEvent) => {
      if (calme || !(e.target as Element).closest?.("#mur, #equipe") || (e.target as Element).closest("a, button")) return;
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam);
      if (ray.ray.intersectPlane(sol, pt)) onde(pt.x, pt.y);
    };
    const partir = () => { force = 0; cible.set(0, 0); };

    const visite = () => {
      const pied = document.getElementById("equipe");
      return { part: borne(scrollY / innerHeight), fin: pied ? borne(1 - pied.getBoundingClientRect().top / innerHeight) : 0 };
    };
    // sans animation, le mur se montre seulement au début et à la fin
    const montrer = () => { const { part, fin } = visite(); el.style.visibility = part < 0.5 || fin > 0.5 ? "visible" : "hidden"; };
    if (calme) { montrer(); addEventListener("scroll", montrer, { passive: true }); }
    let id = 0, avant = 0, debut = 0;
    const boucle = (ms: number) => {
      id = requestAnimationFrame(boucle);
      const dt = Math.min(0.05, (ms - avant) / 1000); avant = ms;
      if (!debut) debut = ms;
      const k = 1 - Math.exp(-dt * 5);
      uniforms.uTemps.value += dt;
      for (const o of uniforms.uOndes.value) if (o.z >= 0) o.z = o.z > 4 ? -1 : o.z + dt;
      // une seule grandeur pilote le mur : posé à l'accueil, dispersé pendant la visite, reposé à la fin
      const { part, fin } = visite();
      // le mur terminé se présente par une première onde
      if (!saluee && !part && ms - debut > 3900) { saluee = true; if (uniforms.uPaysage.value) onde(3.1, 0.2); else onde(0, 2.6); }
      const entree = Math.min(1, (ms - debut - 250) / 3400);
      if (!achevee && fin > 0.995) { achevee = true; if (uniforms.uPaysage.value) onde(3.1, 0.2); else onde(0, 2.6); } else if (fin < 0.3) achevee = false;
      uniforms.uPose.value = Math.max(0, entree) * Math.max(1 - lisse(0.04, 0.95, part), lisse(0.1, 1, fin));
      if (uniforms.uPose.value > posees) poser((uniforms.uPose.value - posees) * tesselles); posees = uniforms.uPose.value;
      uniforms.uVoyage.value = Math.min(lisse(0.1, 0.9, part), 1 - lisse(0.12, 0.72, fin));
      // entre deux chapitres de même couleur, les voyageuses se rassemblent en étoile puis repartent
      let ronde = 0;
      for (const c of ["donnees", "lora", "limites"]) { const p = borne(1 - (document.getElementById(c)?.getBoundingClientRect().top ?? 1e5) / innerHeight); ronde = Math.max(ronde, Math.min(lisse(0.12, 0.46, p), 1 - lisse(0.54, 0.9, p))); }
      uniforms.uRonde.value += (ronde - uniforms.uRonde.value) * (1 - Math.exp(-dt * 14));
      uniforms.uFini.value = lisse(0.4, 1, fin);
      const defile = (scrollY / innerHeight) * 2.6;
      uniforms.uDefile.value += (defile - uniforms.uDefile.value) * (1 - Math.exp(-dt * 7));
      uniforms.uForce.value += (force * (1 - uniforms.uVoyage.value) - uniforms.uForce.value) * k;
      regard.lerp(cible, k * 0.5);
      cam.position.set(regard.x * 0.7 + 0.9, regard.y * 0.45 - 2.1, DISTANCE - 0.3);
      cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      if (force) {
        ray.setFromCamera(ptr, cam);
        if (ray.ray.intersectPlane(sol, pt)) uniforms.uSouris.value.lerp(new Vector2(pt.x, pt.y), Math.min(1, k * 2.4));
      }
      dessiner();
      mosaique?.dessiner(dt);
    };
    const lancer = () => { cancelAnimationFrame(id); if (!calme && !document.hidden) { avant = performance.now(); id = requestAnimationFrame(boucle); } };

    cam.position.set(0.9, -2.1, DISTANCE - 0.3); cam.lookAt(0, 0, 0);
    const ro = new ResizeObserver(tailler); ro.observe(el); tailler(); lancer();
    document.addEventListener("visibilitychange", lancer);
    addEventListener("pointermove", bouger, { passive: true });
    document.documentElement.addEventListener("pointerleave", partir);
    addEventListener("pointerdown", toucher);
    return () => {
      cancelAnimationFrame(id); ro.disconnect();
      removeEventListener("scroll", montrer);
      document.removeEventListener("visibilitychange", lancer);
      removeEventListener("pointermove", bouger); removeEventListener("pointerdown", toucher); document.documentElement.removeEventListener("pointerleave", partir);
      mosaique?.detruire(); mur?.geometry.dispose(); mat.dispose(); rendu.dispose(); rendu.domElement.remove();
    };
  }, []);
  return <div ref={boite} className="mur" aria-hidden="true" />;
}
