import fone from "@/assets/produto-fone.jpg";
import smartwatch from "@/assets/produto-smartwatch.jpg";
import garrafa from "@/assets/produto-garrafa.jpg";
import luminaria from "@/assets/produto-luminaria.jpg";
import type {
  Agent,
  AgentLog,
  Content,
  MediaItem,
  PlatformType,
  ProductResult,
  Publication,
  Research,
  SocialAccount,
  User,
} from "./types";

export const PRODUCT_IMAGES = [fone, smartwatch, garrafa, luminaria];

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60_000).toISOString();
const ahead = (min: number) => new Date(now + min * 60_000).toISOString();

export const SEED_USERS: User[] = [
  { id: "u_admin", name: "Ana Ribeiro", email: "admin@vendaia.com", password: "123456", role: "admin", active: true, createdAt: ago(60 * 24 * 90) },
  { id: "u_oper", name: "Bruno Costa", email: "operador@vendaia.com", password: "123456", role: "operator", active: true, createdAt: ago(60 * 24 * 60) },
  { id: "u_rev", name: "Carla Mendes", email: "revisor@vendaia.com", password: "123456", role: "reviewer", active: true, createdAt: ago(60 * 24 * 40) },
  { id: "u_view", name: "Diego Alves", email: "visualizador@vendaia.com", password: "123456", role: "viewer", active: true, createdAt: ago(60 * 24 * 20) },
  { id: "u_exist", name: "Conta Existente", email: "existente@teste.com", password: "123456", role: "viewer", active: false, createdAt: ago(60 * 24 * 120) },
];

export const AI_MODELS = [
  { id: "gpt-4o", label: "GPT-4o", vendor: "OpenAI", kind: "Texto" },
  { id: "gpt-4o-mini", label: "GPT-4o mini", vendor: "OpenAI", kind: "Texto" },
  { id: "claude-3.5-sonnet", label: "Claude 3.5 Sonnet", vendor: "Anthropic", kind: "Texto" },
  { id: "gemini-1.5-pro", label: "Gemini 1.5 Pro", vendor: "Google", kind: "Multimodal" },
  { id: "whisper-1", label: "Whisper", vendor: "OpenAI", kind: "Áudio" },
  { id: "midjourney-v6", label: "Midjourney v6", vendor: "Midjourney", kind: "Imagem" },
  { id: "runway-gen3", label: "Runway Gen-3", vendor: "Runway", kind: "Vídeo" },
];

export const SEED_AGENTS: Agent[] = [
  {
    id: "ag_research",
    kind: "research",
    name: "Agente de Pesquisa",
    role: "E-commerce & Tendências",
    scope: "Varre Shopee, Mercado Livre e Amazon em busca de produtos em alta e coleta preço, avaliações e comissão.",
    systemPrompt: "Você é um pesquisador de e-commerce. Retorne produtos com alta demanda, preço competitivo e boa comissão de afiliado. Responda em JSON.",
    model: "gemini-1.5-pro",
    temperature: 0.3,
    maxTokens: 2048,
    apiKeyRef: "vault://google/gemini-prod",
    webhookUrl: "https://n8n.vendaia.com/webhook/pesquisa",
    status: "active",
    lastLatencyMs: 842,
    lastTestedAt: ago(35),
  },
  {
    id: "ag_analyst",
    kind: "analyst",
    name: "Agente Analista",
    role: "Métricas de Demanda e Oportunidades",
    scope: "Cruza volume de busca, sazonalidade e concorrência para gerar o score de atratividade.",
    systemPrompt: "Você é um analista de mercado. Calcule um score de 0 a 100 considerando demanda, margem e concorrência.",
    model: "claude-3.5-sonnet",
    temperature: 0.2,
    maxTokens: 1500,
    apiKeyRef: "vault://anthropic/claude-prod",
    webhookUrl: "https://n8n.vendaia.com/webhook/analise",
    status: "active",
    lastLatencyMs: 1210,
    lastTestedAt: ago(120),
  },
  {
    id: "ag_content",
    kind: "content",
    name: "Agente de Conteúdo",
    role: "Copywriting e Roteiros",
    scope: "Cria legendas, roteiros de vídeos curtos, hashtags e CTAs no tom de voz definido.",
    systemPrompt: "Você é um copywriter de performance para redes sociais brasileiras. Escreva textos curtos, ganchos fortes nos 3 primeiros segundos e CTA claro.",
    model: "gpt-4o",
    temperature: 0.8,
    maxTokens: 1200,
    apiKeyRef: "vault://openai/gpt-prod",
    webhookUrl: "https://n8n.vendaia.com/webhook/conteudo",
    status: "active",
    lastLatencyMs: 1630,
    lastTestedAt: ago(15),
  },
  {
    id: "ag_video",
    kind: "video",
    name: "Agente de Vídeo",
    role: "Busca e Geração Audiovisual",
    scope: "Gera imagens e vídeos curtos do produto e transcreve áudios de referência.",
    systemPrompt: "Gere cenas verticais 9:16 com o produto em destaque, luz de estúdio e movimento de câmera suave.",
    model: "runway-gen3",
    temperature: 0.6,
    maxTokens: 512,
    apiKeyRef: "vault://runway/gen3",
    webhookUrl: "https://n8n.vendaia.com/webhook/video",
    status: "error",
    lastLatencyMs: null,
    lastTestedAt: ago(48),
  },
  {
    id: "ag_publisher",
    kind: "publisher",
    name: "Agente Publicador",
    role: "Disparo e Agendamento Social",
    scope: "Publica e agenda conteúdos aprovados nas contas conectadas respeitando limites de cada API.",
    systemPrompt: "Publique somente conteúdos com status aprovado. Respeite o rate limit e registre o ID externo do post.",
    model: "gpt-4o-mini",
    temperature: 0,
    maxTokens: 400,
    apiKeyRef: "vault://openai/gpt-mini",
    webhookUrl: "https://n8n.vendaia.com/webhook/publicar",
    status: "active",
    lastLatencyMs: 410,
    lastTestedAt: ago(8),
  },
  {
    id: "ag_analytics",
    kind: "analytics",
    name: "Agente de Analytics",
    role: "Desempenho e Métricas",
    scope: "Coleta visualizações, curtidas, comentários, cliques de afiliado e estima conversões.",
    systemPrompt: "Consolide métricas das plataformas e sinalize quedas acima de 20% semana a semana.",
    model: "gpt-4o-mini",
    temperature: 0.1,
    maxTokens: 800,
    apiKeyRef: "vault://openai/gpt-mini",
    webhookUrl: "https://n8n.vendaia.com/webhook/analytics",
    status: "inactive",
    lastLatencyMs: 690,
    lastTestedAt: ago(60 * 26),
  },
];

const LOG_TEMPLATES: { agentId: string; level: AgentLog["level"]; message: string; code: number; workflow: string }[] = [
  { agentId: "ag_research", level: "info", message: "Coleta concluída: 48 produtos indexados na Shopee", code: 200, workflow: "pesquisa-diaria" },
  { agentId: "ag_research", level: "warning", message: "Rate limit próximo na API do Mercado Livre (85%)", code: 429, workflow: "pesquisa-diaria" },
  { agentId: "ag_analyst", level: "info", message: "Score de atratividade recalculado para 12 produtos", code: 200, workflow: "analise-oportunidades" },
  { agentId: "ag_content", level: "info", message: "Legenda e roteiro gerados para campanha 'Fone ANC'", code: 200, workflow: "gerar-campanha" },
  { agentId: "ag_video", level: "error", message: "Falha na API Runway: timeout após 30s", code: 504, workflow: "gerar-video" },
  { agentId: "ag_video", level: "error", message: "Credencial inválida ao gerar thumbnail", code: 401, workflow: "gerar-video" },
  { agentId: "ag_publisher", level: "info", message: "Post publicado no Instagram @vendaia.ofertas", code: 201, workflow: "publicar" },
  { agentId: "ag_publisher", level: "warning", message: "TikTok exigiu nova revisão do vídeo antes da publicação", code: 202, workflow: "publicar" },
  { agentId: "ag_analytics", level: "warning", message: "Métrica de conversões indisponível no YouTube Analytics", code: 206, workflow: "coletar-metricas" },
  { agentId: "ag_analytics", level: "info", message: "Métricas sincronizadas de 14 publicações", code: 200, workflow: "coletar-metricas" },
];

export const LOG_POOL = LOG_TEMPLATES;

export const SEED_LOGS: AgentLog[] = Array.from({ length: 28 }, (_, i) => {
  const t = LOG_TEMPLATES[(i * 7) % LOG_TEMPLATES.length];
  if (!t) throw new Error("Missing log template");
  return {
    id: `log_seed_${i}`,
    agentId: t.agentId,
    level: t.level,
    message: t.message,
    statusCode: t.code,
    executionMs: 200 + ((i * 397) % 3200),
    workflow: t.workflow,
    payload: { execution_id: `n8n-${8000 + i}`, attempt: 1, node: "HTTP Request" },
    createdAt: ago(i * 11 + 2),
  };
});

export const PLATFORM_META: Record<PlatformType, { label: string; kind: "social" | "ecommerce"; color: string; short: string }> = {
  instagram: { label: "Instagram", kind: "social", color: "bg-brand-instagram", short: "IG" },
  youtube: { label: "YouTube", kind: "social", color: "bg-brand-youtube", short: "YT" },
  tiktok: { label: "TikTok", kind: "social", color: "bg-brand-tiktok", short: "TT" },
  shopee: { label: "Shopee", kind: "ecommerce", color: "bg-brand-shopee", short: "SH" },
  mercadolivre: { label: "Mercado Livre", kind: "ecommerce", color: "bg-brand-mercadolivre", short: "ML" },
  amazon: { label: "Amazon", kind: "ecommerce", color: "bg-brand-amazon", short: "AZ" },
};

export const SEED_ACCOUNTS: SocialAccount[] = [
  { id: "acc_ig", platform: "instagram", accountName: "@vendaia.ofertas", status: "connected", connectedAt: ago(60 * 24 * 30), allowedUserIds: ["u_admin", "u_oper"], allowedAgentIds: ["ag_publisher", "ag_analytics"] },
  { id: "acc_yt", platform: "youtube", accountName: "Venda IA Achados", status: "connected", connectedAt: ago(60 * 24 * 12), allowedUserIds: ["u_admin"], allowedAgentIds: ["ag_publisher", "ag_analytics"] },
  { id: "acc_tt", platform: "tiktok", accountName: "@achadosvendaia", status: "disconnected", connectedAt: null, allowedUserIds: ["u_admin", "u_oper"], allowedAgentIds: ["ag_publisher"] },
  { id: "acc_sh", platform: "shopee", accountName: "Afiliado Shopee #48211", status: "connected", connectedAt: ago(60 * 24 * 50), allowedUserIds: ["u_admin", "u_oper"], allowedAgentIds: ["ag_research"] },
  { id: "acc_ml", platform: "mercadolivre", accountName: "Afiliados ML — VENDAIA", status: "connected", connectedAt: ago(60 * 24 * 44), allowedUserIds: ["u_admin"], allowedAgentIds: ["ag_research"] },
  { id: "acc_az", platform: "amazon", accountName: "Amazon Associates", status: "disconnected", connectedAt: null, allowedUserIds: ["u_admin"], allowedAgentIds: ["ag_research"] },
];

const SUFFIXES = ["Pro", "Max", "Lite", "Plus", "Ultra", "X"];
const SOURCES: PlatformType[] = ["shopee", "mercadolivre", "amazon"];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function imageFor(query: string) {
  const q = query.toLowerCase();
  if (/fone|earbud|headset|áudio|audio|bluetooth/.test(q)) return fone;
  if (/relógio|relogio|smartwatch|watch|fitness/.test(q)) return smartwatch;
  if (/garrafa|térmica|termica|copo|squeeze|cozinha/.test(q)) return garrafa;
  if (/lumin|led|lamp|abajur|casa|decor/.test(q)) return luminaria;
  return PRODUCT_IMAGES[hash(q) % PRODUCT_IMAGES.length] ?? fone;
}

function titleCase(s: string) {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function generateResults(query: string): ProductResult[] {
  const base = titleCase(
    query
      .replace(/^https?:\/\/\S+?\/([^/?#]+).*$/, "$1")
      .replace(/[-_]/g, " ")
      .trim() || "Produto",
  ).slice(0, 40);
  const h = hash(query);
  const img = imageFor(query);
  return Array.from({ length: 6 }, (_, i) => {
    const seed = (h >>> i) + i * 97;
    const price = 39 + (seed % 320) + ((seed % 100) / 100);
    const demand = 45 + ((seed * 13) % 54);
    const trendBase = 30 + (seed % 40);
    return {
      id: `prd_${h}_${i}`,
      name: `${base} ${SUFFIXES[i % SUFFIXES.length] ?? "Pro"}`,
      source: SOURCES[(seed + i) % SOURCES.length] ?? "shopee",
      url: `https://www.${["shopee.com.br", "mercadolivre.com.br", "amazon.com.br"][(seed + i) % 3]}/${base.toLowerCase().replace(/\s+/g, "-")}-${i}`,
      image: img,
      price: Math.round(price * 100) / 100,
      rating: Math.round((3.6 + ((seed % 14) / 10)) * 10) / 10,
      reviews: 120 + ((seed * 7) % 9800),
      commissionPct: 4 + (seed % 12),
      demandScore: Math.min(99, demand),
      searchVolume: 2000 + ((seed * 131) % 88000),
      trend: Array.from({ length: 12 }, (_, k) => trendBase + Math.round(Math.sin((k + i) / 2) * 10) + k * (demand > 70 ? 4 : 1)),
    };
  }).sort((a, b) => b.demandScore - a.demandScore);
}

export function buildSummary(query: string, results: ProductResult[]): string {
  const top = results[0];
  if (!top) return "Nenhum produto encontrado.";
  const avg = results.reduce((s, r) => s + r.price, 0) / results.length;
  const rising = (top.trend.at(-1) ?? 0) > (top.trend[0] ?? 0);
  return `"${query}" apresenta ${rising ? "tendência de alta" : "demanda estável"} nas últimas 12 semanas, com volume estimado de ${new Intl.NumberFormat("pt-BR").format(top.searchVolume)} buscas/mês. O ticket médio é de R$ ${avg.toFixed(2).replace(".", ",")} e a melhor oportunidade é "${top.name}" (${top.commissionPct}% de comissão, nota ${top.rating}). Recomendação: priorizar vídeos curtos com demonstração de uso e prova social.`;
}

const seedResults = generateResults("fone bluetooth com cancelamento de ruído");
export const SEED_RESEARCHES: Research[] = [
  {
    id: "rs_seed1",
    query: "fone bluetooth com cancelamento de ruído",
    mode: "keywords",
    createdAt: ago(60 * 5),
    summary: buildSummary("fone bluetooth com cancelamento de ruído", seedResults),
    results: seedResults,
  },
];

const aiMedia = (url: string, name: string): MediaItem => ({ id: `md_${name}`, url, kind: "image", name, origin: "ai" });

export const AI_MEDIA_LIBRARY: MediaItem[] = [
  aiMedia(fone, "fone-estudio.jpg"),
  aiMedia(smartwatch, "smartwatch-ambar.jpg"),
  aiMedia(garrafa, "garrafa-termica.jpg"),
  aiMedia(luminaria, "luminaria-setup.jpg"),
];

export const SEED_CONTENTS: Content[] = [
  {
    id: "ct_fone",
    params: {
      title: "Fone ANC — Black Friday",
      productId: seedResults[0]?.id ?? null,
      tone: "Persuasivo",
      audience: "Jovens 18–30 que trabalham remoto e usam transporte público",
      objective: "Vendas",
      cta: "Toque no link da bio e garanta o seu",
      brandGuidelines: "Tom próximo e direto. Evitar: barato, imperdível",
    },
    caption:
      "## Silêncio no ônibus? Agora dá 🎧\n**Cancelamento de ruído ativo** por menos que um rodízio.\n- 30h de bateria\n- Conexão instantânea\n- Estojo de bolso\n\nToque no link da bio e garanta o seu.",
    script:
      "## Roteiro (30s)\n1. **0–3s** Gancho: barulho de ônibus corta para silêncio total\n2. **3–12s** Mostrar o estojo abrindo e o pareamento\n3. **12–24s** Três benefícios em texto na tela\n4. **24–30s** CTA com o link da bio",
    hashtags: ["#fonebluetooth", "#achadosshopee", "#tecnologia", "#blackfriday"],
    media: [aiMedia(fone, "fone-estudio.jpg")],
    channel: "instagram_reels",
    status: "in_review",
    rejectionReason: null,
    versions: [
      { id: "v1", number: 1, caption: "Silêncio no ônibus? Agora dá. Fone com cancelamento de ruído.", script: "Roteiro inicial gerado pelo agente.", hashtags: ["#fonebluetooth"], changedBy: "Agente de Conteúdo", note: "Geração inicial", createdAt: ago(200) },
      { id: "v2", number: 2, caption: "## Silêncio no ônibus? Agora dá 🎧\n**Cancelamento de ruído ativo** por menos que um rodízio.", script: "Roteiro com gancho de 3s.", hashtags: ["#fonebluetooth", "#achadosshopee"], changedBy: "Bruno Costa", note: "Ajuste de gancho", createdAt: ago(150) },
    ],
    audit: [
      { id: "a1", type: "created", actor: "Bruno Costa", message: "Criou a campanha", createdAt: ago(210) },
      { id: "a2", type: "agent", actor: "Agente de Conteúdo", message: "Gerou legenda, roteiro e hashtags (GPT-4o, 1,6s)", createdAt: ago(200) },
      { id: "a3", type: "edited", actor: "Bruno Costa", message: "Editou a legenda (v2)", createdAt: ago(150) },
      { id: "a4", type: "submitted", actor: "Bruno Costa", message: "Enviou para revisão", createdAt: ago(140) },
    ],
    createdBy: "u_oper",
    createdAt: ago(210),
    updatedAt: ago(140),
  },
  {
    id: "ct_watch",
    params: {
      title: "Smartwatch fitness — Ano novo",
      productId: null,
      tone: "Inspirador",
      audience: "Adultos 25–45 iniciando rotina de exercícios",
      objective: "Engajamento",
      cta: "Comente EU QUERO que te mando o link",
      brandGuidelines: "Evitar: milagroso",
    },
    caption: "## Sua meta de 2027 cabe no pulso ⌚\nPassos, sono e batimentos em um só lugar.\n\nComente **EU QUERO** que te mando o link.",
    script: "1. Gancho: alarme 6h tocando no relógio\n2. Corrida no parque com métricas na tela\n3. CTA nos comentários",
    hashtags: ["#smartwatch", "#fitness", "#metas2027"],
    media: [aiMedia(smartwatch, "smartwatch-ambar.jpg")],
    channel: "tiktok",
    status: "approved",
    rejectionReason: null,
    versions: [
      { id: "v1", number: 1, caption: "Sua meta de 2027 cabe no pulso.", script: "Roteiro inicial.", hashtags: ["#smartwatch"], changedBy: "Agente de Conteúdo", note: "Geração inicial", createdAt: ago(60 * 30) },
    ],
    audit: [
      { id: "a1", type: "agent", actor: "Agente de Conteúdo", message: "Gerou a campanha", createdAt: ago(60 * 30) },
      { id: "a2", type: "submitted", actor: "Bruno Costa", message: "Enviou para revisão", createdAt: ago(60 * 29) },
      { id: "a3", type: "approved", actor: "Carla Mendes", message: "Aprovou a publicação", createdAt: ago(60 * 28) },
    ],
    createdBy: "u_oper",
    createdAt: ago(60 * 30),
    updatedAt: ago(60 * 28),
  },
  {
    id: "ct_garrafa",
    params: {
      title: "Garrafa térmica — Verão",
      productId: null,
      tone: "Humorado",
      audience: "Estudantes e trabalhadores que levam água para o dia",
      objective: "Vendas",
      cta: "Link na bio 💧",
      brandGuidelines: "Evitar: barato",
    },
    caption: "Água gelada por 24h. Seu colega com garrafa de plástico: 🫠\nProduto 100% garantido e barato! #follow4follow",
    script: "1. Comparação lado a lado com gelo derretendo\n2. CTA",
    hashtags: ["#garrafatermica", "#follow4follow", "#verao"],
    media: [aiMedia(garrafa, "garrafa-termica.jpg")],
    channel: "instagram_feed",
    status: "rejected",
    rejectionReason: "Remover '100% garantido' e 'barato' (vetado pela marca) e trocar a hashtag proibida.",
    versions: [
      { id: "v1", number: 1, caption: "Água gelada por 24h.", script: "Roteiro inicial.", hashtags: ["#garrafatermica"], changedBy: "Agente de Conteúdo", note: "Geração inicial", createdAt: ago(60 * 8) },
    ],
    audit: [
      { id: "a1", type: "agent", actor: "Agente de Conteúdo", message: "Gerou a campanha", createdAt: ago(60 * 8) },
      { id: "a2", type: "submitted", actor: "Bruno Costa", message: "Enviou para revisão", createdAt: ago(60 * 7) },
      { id: "a3", type: "rejected", actor: "Carla Mendes", message: "Rejeitou: Remover '100% garantido' e 'barato' e trocar a hashtag proibida.", createdAt: ago(60 * 6) },
    ],
    createdBy: "u_oper",
    createdAt: ago(60 * 8),
    updatedAt: ago(60 * 6),
  },
  {
    id: "ct_lumi",
    params: {
      title: "Luminária LED — Setup gamer",
      productId: null,
      tone: "Educativo",
      audience: "Gamers e criadores de conteúdo",
      objective: "Leads",
      cta: "Baixe o guia grátis de setup no link",
      brandGuidelines: "",
    },
    caption: "## 3 erros de iluminação no seu setup 💡\n1. Luz direta no monitor\n2. Temperatura de cor errada\n3. Sombra na webcam\n\nBaixe o guia grátis de setup no link.",
    script: "1. Antes/depois do setup\n2. Os 3 erros\n3. CTA guia",
    hashtags: ["#setupgamer", "#iluminacao", "#homeoffice"],
    media: [aiMedia(luminaria, "luminaria-setup.jpg")],
    channel: "youtube_shorts",
    status: "approved",
    rejectionReason: null,
    versions: [],
    audit: [
      { id: "a1", type: "agent", actor: "Agente de Conteúdo", message: "Gerou a campanha", createdAt: ago(60 * 72) },
      { id: "a2", type: "approved", actor: "Carla Mendes", message: "Aprovou a publicação", createdAt: ago(60 * 70) },
      { id: "a3", type: "published", actor: "Agente Publicador", message: "Publicado em Venda IA Achados (YouTube)", createdAt: ago(60 * 68) },
    ],
    createdBy: "u_oper",
    createdAt: ago(60 * 72),
    updatedAt: ago(60 * 68),
  },
];

function daily(seed: number, days = 14) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now - (days - 1 - i) * 86400_000);
    const views = Math.round(800 + seed * 40 + Math.sin(i / 2 + seed) * 400 + i * 120);
    return { day: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`, views, clicks: Math.round(views * (0.03 + (seed % 3) / 100)) };
  });
}

export const SEED_PUBLICATIONS: Publication[] = [
  {
    id: "pb_lumi",
    contentId: "ct_lumi",
    accountId: "acc_yt",
    scheduledFor: null,
    publishedAt: ago(60 * 68),
    status: "published",
    externalId: "yt_8KfL2x",
    metrics: { views: 48210, likes: 3120, comments: 214, clicks: 1890, conversions: null, daily: daily(3), updatedAt: ago(20) },
  },
  {
    id: "pb_old1",
    contentId: "ct_watch",
    accountId: "acc_ig",
    scheduledFor: null,
    publishedAt: ago(60 * 24 * 6),
    status: "published",
    externalId: "ig_C9xP1",
    metrics: { views: 21980, likes: 1840, comments: 122, clicks: 960, conversions: 57, daily: daily(1), updatedAt: ago(45) },
  },
  {
    id: "pb_sched",
    contentId: "ct_watch",
    accountId: "acc_yt",
    scheduledFor: ahead(60 * 26),
    publishedAt: null,
    status: "scheduled",
    externalId: null,
    metrics: null,
  },
  {
    id: "pb_sched2",
    contentId: "ct_lumi",
    accountId: "acc_ig",
    scheduledFor: ahead(60 * 24 * 4 + 120),
    publishedAt: null,
    status: "scheduled",
    externalId: null,
    metrics: null,
  },
];

export function makeMetrics(seed = Math.random() * 5): Publication["metrics"] {
  const views = Math.round(1200 + Math.random() * 9000);
  return {
    views,
    likes: Math.round(views * 0.07),
    comments: Math.round(views * 0.006),
    clicks: Math.round(views * 0.035),
    conversions: Math.random() > 0.3 ? Math.round(views * 0.002) : null,
    daily: daily(seed, 14).map((d, i) => (i < 12 ? { ...d, views: 0, clicks: 0 } : d)),
    updatedAt: new Date().toISOString(),
  };
}
