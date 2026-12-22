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
