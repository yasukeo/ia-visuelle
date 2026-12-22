import { chemin, CREUX } from "@/lib/etoile";

const NS = "http://www.w3.org/2000/svg";
const entre = (t: number) => t * t * (3 - 2 * t), sort = (t: number) => 1 - Math.pow(1 - t, 4), borne = (t: number) => Math.max(0, Math.min(1, t));

/** Transition entre chapitres : trois étoiles recouvrent l'écran, puis la dernière s'ouvre sur la suite. */
export function iris(auMilieu: () => void) {
  return new Promise<void>((fini) => {
    const w = innerWidth, h = innerHeight, cx = w / 2, cy = h / 2, R = (Math.hypot(cx, cy) / CREUX) * 1.04;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "iris"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const formes = ["#e5a024", "#5cc4be", "#1437a6"].map((c) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("fill", c); p.setAttribute("fill-rule", "evenodd"); svg.appendChild(p); return p;
    });
    document.body.appendChild(svg);
    const FERME = 430, OUVRE = 640, cadre = `M0 0H${w}V${h}H0Z`;
    let t0 = 0, passe = false;
    const pas = (ms: number) => {
      t0 ||= ms;
      const t = ms - t0;
      if (t < FERME) formes.forEach((p, i) => p.setAttribute("d", chemin(cx, cy, R * entre(borne((t / FERME) * 1.35 - i * 0.175)), t * 0.0012)));
      else {
        if (!passe) { passe = true; auMilieu(); }
        const u = borne((t - FERME) / OUVRE);
        // les couleurs quittent l'écran dans l'ordre inverse : le miel ferme la marche
        formes.forEach((p, i) => p.setAttribute("d", cadre + chemin(cx, cy, Math.max(0.1, R * 1.05 * sort(borne(u * 1.25 - (i === 0 ? 0 : i === 1 ? 0.06 : 0.12)))), 0.52 + u * 0.5)));
        if (u >= 1) { svg.remove(); fini(); return; }
      }
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
}
