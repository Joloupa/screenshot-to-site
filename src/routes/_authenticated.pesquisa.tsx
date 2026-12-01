import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, Columns3, History, Loader2, PenSquare, Search, Sparkles, Star, TrendingDown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, Guard, PageHeader, Panel, PanelHeader, PlatformMark, ScoreRing, Sparkline } from "@/components/app/common";
import { AgentRun, StreamingCaret, type RunStep } from "@/components/app/agent-run";
import { FieldError } from "@/components/app/auth-layout";
import { useAppStore } from "@/store/app-store";
import { buildSummary, generateResults } from "@/lib/mock-data";
import { getPlatformMeta } from "@/lib/platform-rules";
import { fmtBRL, fmtCompact, fmtNumber, sleep, streamText, timeAgo, uid } from "@/lib/sim";
import { cn } from "@/lib/utils";
import type { PlatformType, ProductResult, Research } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/pesquisa")({
  head: () => ({
    meta: [
      { title: "Pesquisa de produtos — Venda Inteligente com IA" },
      { name: "description", content: "Descubra produtos em alta com volume de busca, tendência, preço e comissão de afiliado." },
      { property: "og:title", content: "Pesquisa de produtos — Venda Inteligente com IA" },
      { property: "og:description", content: "Inteligência de produtos para afiliados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Guard permission="research.view">
      <ResearchPage />
    </Guard>
  ),
});

type Mode = Research["mode"];
const MODES: { v: Mode; label: string; placeholder: string }[] = [
  { v: "name", label: "Nome do produto", placeholder: "Ex.: Smartwatch fitness com GPS" },
  { v: "keywords", label: "Palavras-chave", placeholder: "Ex.: fone bluetooth, cancelamento de ruído" },
  { v: "category", label: "Categoria", placeholder: "" },
  { v: "url", label: "URL de e-commerce", placeholder: "https://shopee.com.br/produto-..." },
];
const CATEGORIES = ["Eletrônicos", "Casa e decoração", "Esporte e fitness", "Beleza", "Cozinha", "Pet", "Games"];
const SOURCES: PlatformType[] = ["shopee", "mercadolivre", "amazon"];

function ResearchPage() {
  const { researches, addResearch, can } = useAppStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("keywords");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0] ?? "Eletrônicos");
  const [sources, setSources] = useState<PlatformType[]>(SOURCES);
  const [error, setError] = useState<string>();
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<RunStep[]>([]);
  const [current, setCurrent] = useState<Research | null>(researches[0] ?? null);
  const [streamed, setStreamed] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const q = mode === "category" ? category : query.trim();
    if (!q) { setError("Digite o que você quer pesquisar."); return; }
    if (mode === "url" && !/^https?:\/\/(www\.)?(shopee|mercadolivre|amazon)\.[a-z.]+\/.+/.test(q)) { setError("Informe uma URL válida da Shopee, Mercado Livre ou Amazon."); return; }
    if (!sources.length) { setError("Selecione ao menos uma fonte."); return; }
    setError(undefined);
    setRunning(true);
    const base: RunStep[] = [
      { agent: "Agente de Pesquisa", label: `Coletando produtos em ${sources.map((s) => getPlatformMeta(s).label).join(", ")}`, state: "pending" },
      { agent: "Agente de Pesquisa", label: "Normalizando preços, avaliações e comissões", state: "pending" },
      { agent: "Agente Analista", label: "Cruzando volume de busca e sazonalidade", state: "pending" },
      { agent: "Agente Analista", label: "Calculando score de atratividade", state: "pending" },
    ];
    setSteps(base);
    for (let i = 0; i < base.length; i++) {
      setSteps((s) => s.map((x, j) => (j === i ? { ...x, state: "running" } : x)));
      await sleep(700 + Math.random() * 600);
      setSteps((s) => s.map((x, j) => (j === i ? { ...x, state: "done", detail: `${(0.6 + Math.random()).toFixed(1)}s` } : x)));
    }
    let results = generateResults(q);
    const filtered = results.filter((r) => sources.includes(r.source));
    results = filtered.length ? filtered : results;
    const research: Research = { id: uid("rs"), query: q, mode, createdAt: new Date().toISOString(), summary: buildSummary(q, results), results };
    setCurrent(research);
    setStreamed("");
    setRunning(false);
    await streamText(research.summary, setStreamed, { speed: 12 });
    setStreamed(null);
    addResearch(research);
    toast.success(`${results.length} produtos analisados`);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Módulo 04 · Inteligência"
        title="Pesquisa de produtos"
        description="Os agentes de Pesquisa e Analista varrem marketplaces e mostram onde estão as melhores oportunidades de venda."
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <Panel className="p-5">
          <form onSubmit={run} className="space-y-4">
            <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
              <TabsList className="flex-wrap">
                {MODES.map((m) => (
                  <TabsTrigger key={m.v} value={m.v}>
                    {m.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="flex flex-col gap-3 md:flex-row">
              {mode === "category" ? (
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="h-11 flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="h-11 pl-9"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={MODES.find((m) => m.v === mode)?.placeholder}
                    aria-invalid={!!error}
                    aria-label="Termo de pesquisa"
                  />
                </div>
              )}
              <Button type="submit" variant="glow" className="h-11 px-6" disabled={running || !can("research.run")}>
                {running ? <Loader2 className="animate-spin" /> : <Sparkles />} Pesquisar
              </Button>
            </div>
            <FieldError message={error} />
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="text-xs text-muted-foreground">Fontes:</span>
              {SOURCES.map((s) => (
                <label key={s} className="flex items-center gap-2">
                  <Checkbox checked={sources.includes(s)} onCheckedChange={() => setSources((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]))} />
                  {getPlatformMeta(s).label}
                </label>
              ))}
            </div>
          </form>
          {(running || steps.some((s) => s.state === "done")) && steps.length > 0 && (
            <div className="mt-5 rounded-xl border bg-surface p-4">
              <AgentRun steps={steps} />
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader title="Pesquisas recentes" icon={<History className="size-4" />} />
          <ul className="max-h-[260px] divide-y overflow-y-auto">
            {researches.map((r) => (
              <li key={r.id}>
                <button onClick={() => setCurrent(r)} className={cn("w-full px-5 py-3 text-left transition-colors hover:bg-surface", current?.id === r.id && "bg-surface")}>
                  <div className="truncate text-sm font-medium">{r.query}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {r.results.length} produtos · {timeAgo(r.createdAt)}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {current ? (
        <>
          <Synthesis research={current} streamed={streamed} />
          <Comparison
            research={current}
            onCampaign={(p) => navigate({ to: "/estudio", search: { id: undefined, produto: p.id } })}
            canCreate={can("content.create")}
          />
        </>
      ) : (
        <Panel className="mt-4">
          <EmptyState icon={<Search className="size-5" />} title="Faça sua primeira pesquisa" description="Digite um produto, palavras-chave, categoria ou cole o link de um anúncio." />
        </Panel>
      )}
    </div>
  );
}

function Synthesis({ research, streamed }: { research: Research; streamed: string | null }) {
  const r = research.results;
  const top = r[0];
  if (!top) return null;
  const prices = r.map((x) => x.price);
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const first = (top.trend[0] ?? 1);
  const last = (top.trend.at(-1) ?? 1);
  const growth = Math.round(((last - first) / first) * 100);
  const score = Math.round(r.reduce((s, x) => s + x.demandScore, 0) / r.length);

  return (
    <Panel className="mt-4 overflow-hidden">
      <div className="grid lg:grid-cols-[1.4fr_1fr]">
        <div className="relative border-b p-6 lg:border-b-0 lg:border-r">
          <div className="absolute inset-0 bg-hero opacity-60" />
          <div className="relative">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
              <Sparkles className="size-3.5" /> Síntese executiva
            </div>
            <h2 className="mt-2 text-xl font-bold">“{research.query}”</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {streamed !== null ? (
                <>
                  {streamed}
                  <StreamingCaret />
                </>
              ) : (
                research.summary
              )}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2">
          <div className="border-b border-r p-5">
            <div className="text-xs text-muted-foreground">Volume estimado de busca</div>
            <div className="mt-1 font-display text-2xl font-bold">{fmtCompact(top.searchVolume)}</div>
            <div className="text-[11px] text-muted-foreground">buscas/mês</div>
          </div>
          <div className="border-b p-5">
            <div className="text-xs text-muted-foreground">Tendência de vendas</div>
            <div className={cn("mt-1 flex items-center gap-1 font-display text-2xl font-bold", growth >= 0 ? "text-success" : "text-destructive")}>
              {growth >= 0 ? <TrendingUp className="size-5" /> : <TrendingDown className="size-5" />}
              {growth > 0 ? "+" : ""}
              {growth}%
            </div>
            <Sparkline data={top.trend} className="mt-1" />
          </div>
          <div className="border-r p-5">
            <div className="text-xs text-muted-foreground">Faixa de preço</div>
            <div className="mt-1 font-display text-lg font-bold">
              {fmtBRL(Math.min(...prices))} – {fmtBRL(Math.max(...prices))}
            </div>
            <div className="text-[11px] text-muted-foreground">média {fmtBRL(avg)}</div>
          </div>
          <div className="flex items-center gap-3 p-5">
            <ScoreRing value={score} />
            <div>
              <div className="text-xs text-muted-foreground">Score de atratividade</div>
              <div className="text-[11px] text-muted-foreground">{score >= 75 ? "Alta oportunidade" : score >= 55 ? "Oportunidade moderada" : "Baixa oportunidade"}</div>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Comparison({ research, onCampaign, canCreate }: { research: Research; onCampaign: (p: ProductResult) => void; canCreate: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [minScore, setMinScore] = useState(0);
  const [source, setSource] = useState<PlatformType | "all">("all");
  const [sort, setSort] = useState<"score" | "price" | "commission" | "rating">("score");
  const [onlySelected, setOnlySelected] = useState(false);
  const [compare, setCompare] = useState(false);

  const rows = useMemo(() => {
    const r = research.results.filter(
      (p) => p.demandScore >= minScore && (source === "all" || p.source === source) && (!onlySelected || selected.includes(p.id)),
    );
    const key = { score: (p: ProductResult) => -p.demandScore, price: (p: ProductResult) => p.price, commission: (p: ProductResult) => -(p.price * p.commissionPct), rating: (p: ProductResult) => -p.rating }[sort];
    return [...r].sort((a, b) => key(a) - key(b));
  }, [research, minScore, source, sort, onlySelected, selected]);

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const picked = research.results.filter((p) => selected.includes(p.id));

  return (
    <Panel className="mt-4 overflow-hidden">
      <PanelHeader
        title="Comparação de resultados e fontes"
        description="Selecione os produtos mais promissores para comparar ou criar campanha"
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={picked.length < 2} onClick={() => setCompare(true)}>
              <Columns3 /> Comparar ({picked.length})
            </Button>
            {canCreate && (
              <Button size="sm" variant="glow" disabled={picked.length !== 1} onClick={() => picked[0] && onCampaign(picked[0])}>
                <PenSquare /> Criar campanha
              </Button>
            )}
          </div>
        }
      />
      <div className="flex flex-wrap items-center gap-4 border-b bg-surface px-5 py-3 text-sm">
        <div className="flex w-56 items-center gap-3">
          <Label className="shrink-0 text-xs text-muted-foreground">Score mín. {minScore}</Label>
          <Slider min={0} max={95} step={5} value={[minScore]} onValueChange={(v) => setMinScore(v[0] ?? 0)} />
        </div>
        <Select value={source} onValueChange={(v) => setSource(v as PlatformType | "all")}>
          <SelectTrigger className="h-8 w-[160px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as fontes</SelectItem>
            {SOURCES.map((s) => (
              <SelectItem key={s} value={s}>
                {getPlatformMeta(s).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
          <SelectTrigger className="h-8 w-[180px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Ordenar: maior score</SelectItem>
            <SelectItem value="commission">Ordenar: maior comissão</SelectItem>
            <SelectItem value="price">Ordenar: menor preço</SelectItem>
            <SelectItem value="rating">Ordenar: melhor avaliação</SelectItem>
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={onlySelected} onCheckedChange={(v) => setOnlySelected(!!v)} /> Somente selecionados
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="w-10 px-5 py-3" />
              <th className="py-3 font-medium">Produto</th>
              <th className="px-3 py-3 font-medium">Fonte</th>
              <th className="px-3 py-3 text-right font-medium">Preço</th>
              <th className="px-3 py-3 text-right font-medium">Avaliação</th>
              <th className="px-3 py-3 text-right font-medium">Comissão est.</th>
              <th className="px-3 py-3 font-medium">Tendência</th>
              <th className="px-3 py-3 text-center font-medium">Score</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className={cn("border-b last:border-0 hover:bg-surface", selected.includes(p.id) && "bg-primary-soft/30")}>
                <td className="px-5 py-3">
                  <Checkbox checked={selected.includes(p.id)} onCheckedChange={() => toggle(p.id)} aria-label={`Selecionar ${p.name}`} />
                </td>
                <td className="py-3">
                  <div className="flex items-center gap-3">
                    <img src={p.image} alt={p.name} width={40} height={40} loading="lazy" className="size-10 rounded-lg object-cover" />
                    <div className="font-medium">{p.name}</div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <PlatformMark platform={p.source} className="size-6 rounded-md text-[9px]" />
                    <span className="text-xs">{getPlatformMeta(p.source).label}</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-mono">{fmtBRL(p.price)}</td>
                <td className="px-3 py-3 text-right">
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3.5 fill-warning text-warning" />
                    {p.rating}
                  </span>
                  <div className="text-[11px] text-muted-foreground">{fmtNumber(p.reviews)} avaliações</div>
                </td>
                <td className="px-3 py-3 text-right">
                  <div className="font-mono">{fmtBRL((p.price * p.commissionPct) / 100)}</div>
                  <div className="text-[11px] text-muted-foreground">{p.commissionPct}%</div>
                </td>
                <td className="px-3 py-3">
                  <Sparkline data={p.trend} />
                </td>
                <td className="px-3 py-3 text-center">
                  <Badge variant={p.demandScore >= 75 ? "success" : p.demandScore >= 55 ? "warning" : "danger"}>{p.demandScore}</Badge>
                </td>
                <td className="px-5 py-3 text-right">
                  <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    Ver anúncio <ArrowUpRight className="size-3" />
                  </a>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum produto com esses filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={compare} onOpenChange={setCompare}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Comparação lado a lado</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(picked.length, 4)}, minmax(0, 1fr))` }}>
            {picked.slice(0, 4).map((p) => {
              const best = (k: (x: ProductResult) => number) => Math.max(...picked.map(k)) === k(p);
              return (
                <div key={p.id} className="rounded-xl border p-3">
                  <img src={p.image} alt={p.name} className="aspect-square w-full rounded-lg object-cover" loading="lazy" width={300} height={300} />
                  <div className="mt-2 text-sm font-semibold">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{getPlatformMeta(p.source).label}</div>
                  <dl className="mt-3 space-y-1.5 text-xs">
                    {[
                      ["Preço", fmtBRL(p.price), best((x) => -x.price)],
                      ["Avaliação", `${p.rating} ★`, best((x) => x.rating)],
                      ["Comissão", fmtBRL((p.price * p.commissionPct) / 100), best((x) => x.price * x.commissionPct)],
                      ["Score", String(p.demandScore), best((x) => x.demandScore)],
                      ["Buscas/mês", fmtCompact(p.searchVolume), best((x) => x.searchVolume)],
                    ].map(([k, v, isBest]) => (
                      <div key={String(k)} className={cn("flex justify-between rounded-md px-2 py-1", isBest && "bg-success-soft text-success")}>
                        <dt>{k}</dt>
                        <dd className="font-mono font-semibold">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {canCreate && (
                    <Button size="sm" variant="soft" className="mt-3 w-full" onClick={() => onCampaign(p)}>
                      Criar campanha
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
