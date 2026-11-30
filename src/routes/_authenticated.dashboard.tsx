import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Bot, CalendarClock, Eye, MousePointerClick, PenSquare, Search, ShoppingCart, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgentStatusBadge, LevelBadge, PageHeader, Panel, PanelHeader, PlatformMark } from "@/components/app/common";
import { StatCard } from "@/components/app/stat-card";
import { useAppStore } from "@/store/app-store";
import { fmtCompact, fmtDateTime, fmtNumber, timeAgo } from "@/lib/sim";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Painel — Venda Inteligente com IA" },
      { name: "description", content: "Visão geral de agentes, campanhas, publicações e resultados." },
      { property: "og:title", content: "Painel — Venda Inteligente com IA" },
      { property: "og:description", content: "Visão geral da operação de vendas com IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { currentUser, agents, logs, contents, publications, accounts, can } = useAppStore();

  const published = publications.filter((p) => p.status === "published");
  const totals = useMemo(() => {
    const sum = (k: "views" | "clicks" | "conversions") => published.reduce((s, p) => s + (p.metrics?.[k] ?? 0), 0);
    return { views: sum("views"), clicks: sum("clicks"), conversions: sum("conversions") };
  }, [published]);

  const recent = logs.slice(0, 50);
  const successRate = recent.length ? Math.round((recent.filter((l) => l.level !== "error").length / recent.length) * 100) : 100;

  const chart = useMemo(() => {
    const map = new Map<string, { day: string; views: number; clicks: number }>();
    published.forEach((p) =>
      p.metrics?.daily.forEach((d) => {
        const cur = map.get(d.day) ?? { day: d.day, views: 0, clicks: 0 };
        cur.views += d.views;
        cur.clicks += d.clicks;
        map.set(d.day, cur);
      }),
    );
    return Array.from(map.values());
  }, [published]);

  const pipeline = [
    { label: "Rascunhos", value: contents.filter((c) => c.status === "draft").length },
    { label: "Em revisão", value: contents.filter((c) => c.status === "in_review").length },
    { label: "Aprovados", value: contents.filter((c) => c.status === "approved").length },
    { label: "Agendados", value: publications.filter((p) => p.status === "scheduled").length },
    { label: "Publicados", value: published.length },
  ];

  const upcoming = publications
    .filter((p) => p.status === "scheduled" && p.scheduledFor)
    .sort((a, b) => (a.scheduledFor ?? "").localeCompare(b.scheduledFor ?? ""))
    .slice(0, 4);

  return (
    <div>
      <PageHeader
        eyebrow="Visão geral"
        title={`Olá, ${currentUser?.name.split(" ")[0]} 👋`}
        description="Acompanhe o que seus agentes estão fazendo e onde estão as próximas oportunidades."
        actions={
          <>
            {can("research.run") && (
              <Button variant="outline" asChild>
                <Link to="/pesquisa">
                  <Search /> Nova pesquisa
                </Link>
              </Button>
            )}
            {can("content.create") && (
              <Button variant="glow" asChild>
                <Link to="/estudio" search={{ id: undefined }}>
                  <PenSquare /> Nova campanha
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visualizações" value={fmtCompact(totals.views)} icon={<Eye className="size-4" />} hint={`${published.length} posts publicados`} />
        <StatCard label="Cliques no link de afiliado" value={fmtCompact(totals.clicks)} icon={<MousePointerClick className="size-4" />} hint={`CTR ${totals.views ? ((totals.clicks / totals.views) * 100).toFixed(1) : 0}%`} />
        <StatCard label="Conversões estimadas" value={fmtNumber(totals.conversions)} icon={<ShoppingCart className="size-4" />} hint="Algumas plataformas não informam" />
        <StatCard
          label="Sucesso dos agentes"
          value={`${successRate}%`}
          tone={successRate < 85 ? "warning" : "default"}
          icon={<Zap className="size-4" />}
          hint="Últimas 50 execuções"
        />
      </div>

      <Panel className="mt-4 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">Fluxo de conteúdo</h3>
          {can("approvals.view") && (
            <Link to="/aprovacoes" search={{ id: undefined }} className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              Ver aprovações <ArrowRight className="size-3" />
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {pipeline.map((p, i) => (
            <div key={p.label} className="relative rounded-xl border bg-surface p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">0{i + 1}</div>
              <div className="mt-1 font-display text-2xl font-bold">{p.value}</div>
              <div className="text-xs text-muted-foreground">{p.label}</div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <PanelHeader title="Desempenho — últimos 14 dias" description="Visualizações e cliques somados de todas as contas" />
          <div className="h-[280px] p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ left: -10, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => fmtCompact(v)} />
                <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="views" name="Visualizações" stroke="var(--chart-1)" fill="url(#gv)" strokeWidth={2} />
                <Area type="monotone" dataKey="clicks" name="Cliques" stroke="var(--chart-2)" fill="url(#gc)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Agentes"
            icon={<Bot className="size-4" />}
            actions={
              <Link to="/agentes" className="text-xs font-medium text-primary hover:underline">
                Gerenciar
              </Link>
            }
          />
          <ul className="divide-y">
            {agents.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{a.name}</div>
                  <div className="truncate font-mono text-[11px] text-muted-foreground">
                    {a.model} · {a.lastLatencyMs ? `${a.lastLatencyMs} ms` : "—"}
                  </div>
                </div>
                <AgentStatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Atividade recente"
            description="Execuções dos workflows em tempo real"
            actions={
              <Link to="/monitoramento" className="text-xs font-medium text-primary hover:underline">
                Ver logs
              </Link>
            }
          />
          <ul className="divide-y">
            {logs.slice(0, 6).map((l) => (
              <li key={l.id} className="flex items-start gap-3 px-5 py-3 animate-fade-up">
                <LevelBadge level={l.level} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{l.message}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {agents.find((a) => a.id === l.agentId)?.name} · {timeAgo(l.createdAt)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader
            title="Próximas publicações"
            icon={<CalendarClock className="size-4" />}
            actions={
              <Link to="/publicacoes" className="text-xs font-medium text-primary hover:underline">
                Agenda
              </Link>
            }
          />
          {upcoming.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">Nada agendado ainda.</div>
          ) : (
            <ul className="divide-y">
              {upcoming.map((p) => {
                const c = contents.find((x) => x.id === p.contentId);
                const acc = accounts.find((a) => a.id === p.accountId);
                return (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                    {acc && <PlatformMark platform={acc.platform} className="size-8" />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{c?.params.title}</div>
                      <div className="text-xs text-muted-foreground">{acc?.accountName}</div>
                    </div>
                    <div className="text-right font-mono text-xs">{p.scheduledFor ? fmtDateTime(p.scheduledFor) : ""}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
