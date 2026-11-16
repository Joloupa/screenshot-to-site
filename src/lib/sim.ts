export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const rand = (min: number, max: number) => Math.round(min + Math.random() * (max - min));
export const uid = (p = "id") => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

/** Simula streaming de texto token a token. */
export async function streamText(
  text: string,
  onChunk: (partial: string) => void,
  opts: { speed?: number; signal?: { cancelled: boolean } } = {},
) {
  const words = text.split(/(\s+)/);
  let acc = "";
  for (const w of words) {
    if (opts.signal?.cancelled) return acc;
    acc += w;
    onChunk(acc);
    await sleep(opts.speed ?? 14);
  }
  return acc;
}

export const fmtNumber = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
export const fmtCompact = (n: number) =>
  new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
export const fmtBRL = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
export const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(iso));
export function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora";
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} h`;
  return `há ${Math.floor(diff / 86400)} d`;
}
