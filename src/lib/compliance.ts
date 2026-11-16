import type { Channel } from "./types";

export const CHANNEL_LABELS: Record<Channel, string> = {
  instagram_feed: "Instagram Feed",
  instagram_reels: "Instagram Reels",
  youtube_shorts: "YouTube Shorts",
  tiktok: "TikTok",
};

/** Limite de caracteres de legenda por canal. */
export const CAPTION_LIMITS: Record<Channel, number> = {
  instagram_feed: 2200,
  instagram_reels: 2200,
  youtube_shorts: 1000,
  tiktok: 2200,
};

export const MAX_HASHTAGS = 30;

export const FORBIDDEN_HASHTAGS = ["#follow4follow", "#like4like", "#curtiparacurtir", "#seguidores", "#ganhedinheirofacil", "#milagre"];
const COPYRIGHT_TERMS = ["nike", "disney", "marvel", "netflix", "música de fundo oficial"];
const RISKY_CLAIMS = ["100% garantido", "cura", "milagroso", "sem riscos"];

export type CheckStatus = "pass" | "warn" | "fail";

export interface ComplianceCheck {
  id: "length" | "hashtags" | "forbidden" | "brand" | "copyright" | "claims";
  label: string;
  status: CheckStatus;
  detail: string;
}

export function plainText(md: string): string {
  return md.replace(/[#*_`>-]/g, "").replace(/\s+/g, " ").trim();
}

export function runCompliance(input: {
  caption: string;
  script: string;
  hashtags: string[];
  channel: Channel;
  brandGuidelines: string;
}): ComplianceCheck[] {
  const text = plainText(input.caption);
  const limit = CAPTION_LIMITS[input.channel];
  const all = `${input.caption}\n${input.script}`.toLowerCase();
  const tags = input.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`).toLowerCase());
  const forbidden = tags.filter((t) => FORBIDDEN_HASHTAGS.includes(t));
  const copyright = COPYRIGHT_TERMS.filter((t) => all.includes(t));
  const claims = RISKY_CLAIMS.filter((t) => all.includes(t));

  const brandWords = input.brandGuidelines
    .toLowerCase()
    .split(/evitar:|não usar:|proibido:/)[1]
    ?.split(/[,;\n]/)
    .map((w) => w.trim())
    .filter(Boolean) ?? [];
  const brandHits = brandWords.filter((w) => all.includes(w));

  return [
    {
      id: "length",
      label: "Tamanho do texto",
      status: text.length === 0 ? "fail" : text.length > limit ? "fail" : text.length > limit * 0.9 ? "warn" : "pass",
      detail: `${text.length}/${limit} caracteres para ${CHANNEL_LABELS[input.channel]}`,
    },
    {
      id: "hashtags",
      label: "Quantidade de hashtags",
      status: tags.length > MAX_HASHTAGS ? "fail" : tags.length === 0 ? "warn" : "pass",
      detail: tags.length === 0 ? "Nenhuma hashtag — alcance pode ser menor" : `${tags.length}/${MAX_HASHTAGS} hashtags`,
    },
    {
      id: "forbidden",
      label: "Hashtags proibidas",
      status: forbidden.length ? "fail" : "pass",
      detail: forbidden.length ? `Remover: ${forbidden.join(", ")}` : "Nenhuma hashtag banida encontrada",
    },
    {
      id: "brand",
      label: "Diretrizes de marca",
      status: brandHits.length ? "fail" : "pass",
      detail: brandHits.length ? `Termos vetados pela marca: ${brandHits.join(", ")}` : "Texto aderente às diretrizes",
    },
    {
      id: "copyright",
      label: "Direitos autorais",
      status: copyright.length ? "warn" : "pass",
      detail: copyright.length ? `Possível uso de marca de terceiros: ${copyright.join(", ")}` : "Nenhum risco detectado",
    },
    {
      id: "claims",
      label: "Promessas enganosas",
      status: claims.length ? "fail" : "pass",
      detail: claims.length ? `Evite afirmações como: ${claims.join(", ")}` : "Sem promessas proibidas pelo CONAR",
    },
  ];
}

export function complianceScore(checks: ComplianceCheck[]): number {
  const pts = checks.reduce((s, c) => s + (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0);
  return Math.round((pts / checks.length) * 100);
}

export const MIN_REJECTION_LENGTH = 10;

export function validateRejection(reason: string): string | null {
  const r = reason.trim();
  if (!r) return "A justificativa é obrigatória para rejeitar.";
  if (r.length < MIN_REJECTION_LENGTH) return `Descreva a orientação com ao menos ${MIN_REJECTION_LENGTH} caracteres.`;
  return null;
}
