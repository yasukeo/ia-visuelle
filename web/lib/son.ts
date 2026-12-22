/** Son de céramique, synthétisé sur place. Éteint par défaut ; seul un clic l'allume. */
const GAMME = [0, 1, 4, 5, 7, 8, 10]; // mode hijaz
let ctx: AudioContext | null = null, entree: GainNode, tesselles: AudioBuffer[] = [], actif = false, reste = 0;

function fabriquer(c: AudioContext) {
  const sr = c.sampleRate;
  tesselles = Array.from({ length: 14 }, (_, i) => {
    const f = 1174.7 * Math.pow(2, (GAMME[i % 7] + 12 * Math.floor(i / 7)) / 12), n = Math.floor(sr * 0.22), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let k = 0; k < n; k++) {
      const t = k / sr;
      d[k] = (0.55 * Math.sin(6.2832 * f * t) * Math.exp(-t * 34) + 0.3 * Math.sin(6.2832 * f * 2.76 * t) * Math.exp(-t * 62) + 0.14 * Math.sin(6.2832 * f * 5.4 * t) * Math.exp(-t * 110) + 0.3 * (Math.random() * 2 - 1) * Math.exp(-t * 900)) * Math.min(1, t * 3000);
    }
    return b;
  });
  // une petite cour carrelée
  const m = Math.floor(sr * 1.3), r = c.createBuffer(2, m, sr);
  for (let v = 0; v < 2; v++) { const d = r.getChannelData(v); for (let k = 0; k < m; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / m, 3.2); }
  entree = c.createGain(); entree.gain.value = 0.5;
  const salle = c.createConvolver(), humide = c.createGain(), frein = c.createDynamicsCompressor(); salle.buffer = r; humide.gain.value = 0.22;
  entree.connect(frein); entree.connect(salle); salle.connect(humide); humide.connect(frein); frein.connect(c.destination);
}

function grain(quand: number, force: number, cote: number) {
  if (!ctx) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
  s.buffer = tesselles[Math.floor(Math.random() * tesselles.length)]; s.playbackRate.value = 0.995 + Math.random() * 0.01;
  g.gain.value = force * (0.4 + Math.random() * 0.6); p.pan.value = Math.max(-1, Math.min(1, cote));
  s.connect(g).connect(p).connect(entree); s.start(ctx.currentTime + quand);
}

/** Une onde : les clics se resserrent puis s'éteignent. */
export function pluie(n: number, duree: number, force = 0.2, cote = 0) {
  if (!actif) return;
  for (let i = 0; i < n; i++) { const t = Math.pow(Math.random(), 0.8); grain(t * duree, force * (1 - t * 0.7), cote + (Math.random() - 0.5) * (0.4 + t)); }
}
/** Pose liée au défilement : `n` tesselles viennent de se poser pendant cette image. */
export function poser(n: number) {
  if (!actif || n <= 0) return;
  reste = Math.min(3, reste + n * 0.045);
  while (reste >= 1) { reste--; grain(Math.random() * 0.03, 0.13, Math.random() * 1.4 - 0.7); }
}
export async function basculerSon() {
  if (!ctx) { ctx = new AudioContext(); fabriquer(ctx); }
  actif = !actif;
  if (actif) { await ctx.resume(); pluie(16, 0.7, 0.24); } else setTimeout(() => { if (!actif) void ctx?.suspend(); }, 900);
  return actif;
}
