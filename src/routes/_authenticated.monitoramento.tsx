import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, Info, Loader2, Pause, Play, RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Guard, LevelBadge, PageHeader, Panel, PanelHeader, StatusDot } from "@/components/app/common";
import { useAppStore } from "@/store/app-store";
import { fmtTime } from "@/lib/sim";
import { cn } from "@/lib/utils";
import type { AgentLog, LogLevel } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/monitoramento")({
  head: () => ({
    meta: [
      { title: "Monitoramento — Venda Inteligente com IA" },
      { name: "description", content: "Logs de execução dos agentes em tempo real, taxa de sucesso e reexecução de workflows." },
      { property: "og:title", content: "Monitoramento — Venda Inteligente com IA" },
      { property: "og:description", content: "Acompanhe e trate erros dos agentes de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Guard permission="logs.view">
      <MonitorPage />
    </Guard>
  ),
});

function MonitorPage() {
  const { logs, agents, liveLogs, setLiveLogs, retryLog, can } = useAppStore();
  const [level, setLevel] = useState<LogLevel | "all">("all");
  const [agentId, setAgentId] = useState("all");
  const [retrying, setRetrying] = useState<string | null>(null);
  const [rerunning, setRerunning] = useState<string | null>(null);
  const [detail, setDetail] = useState<AgentLog | null>(null);

  const filtered = logs.filter((l) => (level === "all" || l.level === level) && (agentId === "all" || l.agentId === agentId));
  const counts = { info: logs.filter((l) => l.level === "info").length, warning: logs.filter((l) => l.level === "warning").length, error: logs.filter((l) => l.level === "error").length };

  const perAgent = useMemo(
    () =>
      agents.map((a) => {
        const ls = logs.filter((l) => l.agentId === a.id);
        const ok = ls.filter((l) => l.level !== "error").length;
        return { agent: a, total: ls.length, rate: ls.length ? Math.round((ok / ls.length) * 100) : 100, lastError: ls.find((l) => l.level === "error") };
      }),
    [agents, logs],
  );

  async function retry(l: AgentLog) {
    setRetrying(l.id);
    const ok = await retryLog(l.id);
    setRetrying(null);
    ok ? toast.success("Retentativa concluída com sucesso") : toast.error("A retentativa falhou novamente");
  }

  async function rerun(agentLogId: string) {
    setRerunning(agentLogId);
    const ok = await retryLog(agentLogId);
    setRerunning(null);
    ok ? toast.success("Workflow reexecutado no n8n") : toast.error("Workflow falhou — verifique credenciais");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Módulo 02 · Observabilidade"
        title="Monitoramento dos agentes"
        description="Logs de execução em tempo real dos workflows n8n. Reexecute manualmente quando uma API falhar."
        actions={
          <Button variant={liveLogs ? "soft" : "outline"} onClick={() => setLiveLogs(!liveLogs)}>
            {liveLogs ? (
              <>
                <Pause /> Pausar stream
              </>
            ) : (
              <>
                <Play /> Retomar stream
              </>
            )}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            { k: "info", label: "Info", icon: Info, cls: "bg-info-soft text-info" },
            { k: "warning", label: "Warnings", icon: AlertTriangle, cls: "bg-warning-soft text-warning" },
            { k: "error", label: "Erros", icon: XCircle, cls: "bg-destructive-soft text-destructive" },
          ] as const
        ).map((c) => (
          <button
            key={c.k}
            onClick={() => setLevel(level === c.k ? "all" : c.k)}
            className={cn("flex items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-card transition-colors", level === c.k && "border-primary")}
          >
            <div className={cn("flex size-10 items-center justify-center rounded-xl", c.cls)}>
              <c.icon className="size-5" />
            </div>
            <div>
              <div className="font-display text-2xl font-bold">{counts[c.k]}</div>
              <div className="text-xs text-muted-foreground">{c.label}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_340px]">
        <Panel className="overflow-hidden">
          <PanelHeader
            title="Logs de execução"
            description={`${filtered.length} registros`}
            actions={
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                  <StatusDot tone={liveLogs ? "success" : "muted"} /> {liveLogs ? "Ao vivo" : "Pausado"}
                </span>
                <Select value={agentId} onValueChange={setAgentId}>
                  <SelectTrigger className="h-8 w-[170px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os agentes</SelectItem>
                    {agents.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={level} onValueChange={(v) => setLevel(v as LogLevel | "all")}>
                  <SelectTrigger className="h-8 w-[110px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            }
          />
          <div className="max-h-[620px] overflow-y-auto font-mono text-xs">
            {filtered.length === 0 && <div className="p-10 text-center text-muted-foreground">Nenhum log para este filtro.</div>}
            {filtered.slice(0, 120).map((l) => (
              <div
                key={l.id}
                className={cn("flex items-center gap-3 border-b px-4 py-2.5 animate-fade-up hover:bg-surface", l.level === "error" && "bg-destructive-soft/30")}
              >
                <span className="w-16 shrink-0 text-muted-foreground">{fmtTime(l.createdAt)}</span>
                <LevelBadge level={l.level} />
                <span className="hidden w-32 shrink-0 truncate text-muted-foreground md:block">{agents.find((a) => a.id === l.agentId)?.name.replace("Agente ", "")}</span>
                <button className="min-w-0 flex-1 truncate text-left font-sans text-[13px] text-foreground hover:underline" onClick={() => setDetail(l)}>
                  {l.message}
                </button>
                <span className="hidden shrink-0 text-muted-foreground sm:block">
                  {l.statusCode} · {l.executionMs}ms
                </span>
                {l.level === "error" && can("logs.retry") && (
                  <Button size="sm" variant="outline" className="h-7 shrink-0 px-2 text-[11px]" disabled={retrying === l.id || l.retried} onClick={() => retry(l)}>
                    {retrying === l.id ? <Loader2 className="animate-spin" /> : <RotateCcw />}
                    {l.retried ? "Retentado" : "Tentar de novo"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Taxa de sucesso por agente" />
          <ul className="divide-y">
            {perAgent.map(({ agent, total, rate, lastError }) => (
              <li key={agent.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{agent.name}</span>
                  <span className={cn("font-mono text-xs", rate < 80 ? "text-destructive" : rate < 95 ? "text-warning" : "text-success")}>{rate}%</span>
                </div>
                <Progress value={rate} className="mt-2 h-1.5" />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{total} execuções</span>
                  {lastError && can("logs.retry") && (
                    <button className="flex items-center gap-1 font-medium text-primary hover:underline disabled:opacity-50" disabled={rerunning === lastError.id} onClick={() => rerun(lastError.id)}>
                      {rerunning === lastError.id ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />} Reexecutar workflow
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes da execução</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <LevelBadge level={detail.level} /> {detail.message}
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ["Agente", agents.find((a) => a.id === detail.agentId)?.name],
                  ["Workflow", detail.workflow],
                  ["Status HTTP", detail.statusCode],
                  ["Tempo de execução", `${detail.executionMs} ms`],
                ].map(([k, v]) => (
                  <div key={String(k)} className="rounded-lg bg-surface p-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="mt-0.5 font-mono">{String(v)}</dd>
                  </div>
                ))}
              </dl>
              <pre className="max-h-60 overflow-auto rounded-lg bg-phone p-3 font-mono text-[11px] text-overlay-foreground">{JSON.stringify(detail.payload, null, 2)}</pre>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
