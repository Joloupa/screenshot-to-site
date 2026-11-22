import type { CampaignParams, Tone } from "./types";

const HOOKS: Record<Tone, (p: string) => string> = {
  Persuasivo: (p) => `Você ainda não tem o ${p}? Então está pagando caro pela falta dele.`,
  Educativo: (p) => `3 coisas que ninguém te conta antes de comprar um ${p}`,
  Humorado: (p) => `Eu antes do ${p}: 🫠 Eu depois: 😎`,
  Inspirador: (p) => `Pequenas escolhas mudam a rotina. O ${p} é uma delas.`,
  Urgente: (p) => `Últimas horas: ${p} com o menor preço do mês ⏰`,
};

const BENEFITS = ["Entrega rápida para todo o Brasil", "Avaliação acima de 4,5 ⭐", "Garantia do vendedor", "Parcelamento sem juros", "Mais vendido da categoria"];

function slug(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
}

export function generateCampaign(params: CampaignParams, productName: string, feedback?: string | null) {
  const p = productName || params.title || "produto";
  const hook = HOOKS[params.tone](p);
  const goal = params.objective === "Vendas" ? "garantir o seu" : params.objective === "Leads" ? "receber o guia completo" : "contar nos comentários o que achou";
  const cta = params.cta || `Toque no link da bio para ${goal}`;
  const caption = [
    `## ${hook}`,
    `Feito para ${params.audience || "quem quer praticidade no dia a dia"}.`,
    ...BENEFITS.slice(0, 3).map((b) => `- ${b}`),
    "",
    `**${cta}**`,
  ].join("\n");

  const script = [
    `## Roteiro curto (30s) — ${params.tone}`,
    `1. **0–3s · Gancho:** "${hook}"`,
    `2. **3–10s · Problema:** mostrar a dor do público (${params.audience || "rotina corrida"})`,
    `3. **10–22s · Demonstração:** ${p} em uso, close nos detalhes e benefício principal`,
    `4. **22–27s · Prova social:** avaliações reais na tela`,
    `5. **27–30s · CTA:** ${cta}`,
    feedback ? `\n*Ajustado conforme revisão: ${feedback}*` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const base = slug(p).slice(0, 24);
  const hashtags = [`#${base}`, "#achadinhos", "#oferta", params.objective === "Vendas" ? "#promocao" : params.objective === "Leads" ? "#dicas" : "#comenta", "#reels"];
  return { caption, script, hashtags: Array.from(new Set(hashtags)) };
}
