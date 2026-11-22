import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Settings2, Webhook, XCircle, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AgentStatusBadge, Guard, PageHeader, Panel } from "@/components/app/common";
import { FieldError } from "@/components/app/auth-layout";
import { AGENT_ICONS } from "@/components/app/agent-icons";
import { useAppStore } from "@/store/app-store";
import { AI_MODELS } from "@/lib/mock-data";
import { timeAgo } from "@/lib/sim";
import { cn } from "@/lib/utils";
import type { Agent } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/agentes")({
  head: () => ({
    meta: [
      { title: "Agentes de IA — Venda Inteligente com IA" },
      { name: "description", content: "Configure os 6 agentes de IA, seus modelos, credenciais e webhooks n8n." },
      { property: "og:title", content: "Agentes de IA — Venda Inteligente com IA" },
      { property: "og:description", content: "Gerencie e teste seus agentes de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Guard permission="agents.view">
      <AgentsPage />
    </Guard>
  ),
});

function AgentsPage() {
  const { agents, can } = useAppStore();
  const [editing, setEditing] = useState<Agent | null>(null);
  const active = agents.filter((a) => a.status === "active").length;

  return (
    <div>
      <PageHeader
        eyebrow="Módulo 02 · Orquestração"
        title="Agentes de IA"
        description="Defina o papel, as instruções e o modelo de cada agente. Teste a conexão com o workflow n8n antes de colocar em produção."
        actions={
          <div className="flex items-center gap-2 rounded-lg border bg-surface px-3 py-2 text-sm">
            <Activity className="size-4 text-primary" />
            <strong>{active}</strong> de {agents.length} ativos
          </div>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((a, i) => (
          <AgentCard key={a.id} agent={a} index={i} onEdit={() => setEditing(a)} canTest={can("agents.test")} />
        ))}
      </div>
      <AgentEditor agent={editing} onClose={() => setEditing(null)} readOnly={!can("agents.manage")} />
    </div>
  );
}

function AgentCard({ agent, index, onEdit, canTest }: { agent: Agent; index: number; onEdit: () => void; canTest: boolean }) {
  const { testAgent } = useAppStore();
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; latency: number; error: string | null } | null>(null);
  const Icon = AGENT_ICONS[agent.kind];
  const model = AI_MODELS.find((m) => m.id === agent.model);

  async function run() {
    setTesting(true);
    setResult(null);
    const r = await testAgent(agent.id);
    setTesting(false);
    setResult(r);
    if (r.ok) toast.success(`${agent.name}: conexão OK`, { description: `Latência ${r.latency} ms` });
    else toast.error(`${agent.name}: falha na conexão`, { description: r.error ?? undefined });
  }

  return (
    <Panel className="flex flex-col p-5 animate-fade-up" >
      <div className="flex items-start justify-between gap-3" style={{ animationDelay: `${index * 50}ms` }}>
        <div className="flex items-center gap-3">
          <div className={cn("flex size-11 items-center justify-center rounded-xl", agent.status === "error" ? "bg-destructive-soft text-destructive" : "bg-primary-soft text-primary")}>
            <Icon className="size-5" />
          </div>
          <div>
            <div className="font-semibold">{agent.name}</div>
            <div className="text-xs text-muted-foreground">{agent.role}</div>
          </div>
        </div>
        <AgentStatusBadge status={agent.status} />
      </div>
      <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{agent.scope}</p>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-surface p-2.5">
          <dt className="text-muted-foreground">Modelo</dt>
          <dd className="mt-0.5 font-mono font-medium">{model?.label ?? agent.model}</dd>
        </div>
        <div className="rounded-lg bg-surface p-2.5">
          <dt className="text-muted-foreground">Latência</dt>
          <dd className="mt-0.5 font-mono font-medium">{agent.lastLatencyMs ? `${agent.lastLatencyMs} ms` : "—"}</dd>
        </div>
      </dl>

      {(testing || result) && (
        <div
          className={cn(
            "mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
            testing && "border-primary/30 bg-primary-soft/40",
            result?.ok && "border-success/30 bg-success-soft text-success",
            result && !result.ok && "border-destructive/30 bg-destructive-soft text-destructive",
          )}
        >
          {testing ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-primary" /> Chamando webhook n8n e modelo…
            </>
          ) : result?.ok ? (
            <>
              <CheckCircle2 className="size-3.5" /> Ativo · {result.latency} ms
            </>
          ) : (
            <>
              <XCircle className="size-3.5" /> Erro · {result?.error}
            </>
          )}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        <span className="font-mono text-[11px] text-muted-foreground">{agent.lastTestedAt ? `testado ${timeAgo(agent.lastTestedAt)}` : "nunca testado"}</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Settings2 /> Configurar
          </Button>
          {canTest && (
            <Button size="sm" variant="soft" onClick={run} disabled={testing}>
              {testing ? <Loader2 className="animate-spin" /> : <Zap />} Testar Agente
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}

function AgentEditor({ agent, onClose, readOnly }: { agent: Agent | null; onClose: () => void; readOnly: boolean }) {
  return (
    <Sheet open={!!agent} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">{agent && <EditorBody key={agent.id} agent={agent} onClose={onClose} readOnly={readOnly} />}</SheetContent>
    </Sheet>
  );
}

function EditorBody({ agent, onClose, readOnly }: { agent: Agent; onClose: () => void; readOnly: boolean }) {
  const { updateAgent } = useAppStore();
  const [f, setF] = useState(agent);
  const [showKey, setShowKey] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"name" | "systemPrompt" | "webhookUrl" | "apiKeyRef", string>>>({});
  const set = <K extends keyof Agent>(k: K, v: Agent[K]) => setF((s) => ({ ...s, [k]: v }));

  function save() {
    const e: Partial<Record<"name" | "systemPrompt" | "webhookUrl" | "apiKeyRef", string>> = {};
    if (!f.name.trim()) e.name = "Informe o nome do agente.";
    if (f.systemPrompt.trim().length < 20) e.systemPrompt = "As instruções devem ter ao menos 20 caracteres.";
    if (!/^https:\/\/.+/.test(f.webhookUrl)) e.webhookUrl = "Use uma URL HTTPS válida do webhook n8n.";
    if (!f.apiKeyRef.trim()) e.apiKeyRef = "Informe a referência da chave de API.";
    setErrors(e);
    if (Object.keys(e).length) return;
    updateAgent(agent.id, f);
    toast.success("Configurações do agente salvas");
    onClose();
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>{agent.name}</SheetTitle>
        <SheetDescription>{readOnly ? "Somente leitura para o seu perfil." : "Ajuste o comportamento, modelo e credenciais."}</SheetDescription>
      </SheetHeader>
      <fieldset disabled={readOnly} className="mt-2 px-4">
        <Tabs defaultValue="perfil">
          <TabsList className="w-full">
            <TabsTrigger value="perfil" className="flex-1">
              Perfil
            </TabsTrigger>
            <TabsTrigger value="modelo" className="flex-1">
              Modelo & credenciais
            </TabsTrigger>
          </TabsList>
          <TabsContent value="perfil" className="space-y-4 pt-3">
            <div>
              <Label>Nome</Label>
              <Input className="mt-1.5" value={f.name} onChange={(e) => set("name", e.target.value)} />
              <FieldError message={errors.name} />
            </div>
            <div>
              <Label>Papel</Label>
              <Input className="mt-1.5" value={f.role} onChange={(e) => set("role", e.target.value)} />
            </div>
            <div>
              <Label>Escopo de atuação</Label>
              <Textarea className="mt-1.5" rows={3} value={f.scope} onChange={(e) => set("scope", e.target.value)} />
            </div>
            <div>
              <Label>Instruções de sistema (system prompt)</Label>
              <Textarea className="mt-1.5 font-mono text-xs" rows={6} value={f.systemPrompt} onChange={(e) => set("systemPrompt", e.target.value)} />
              <FieldError message={errors.systemPrompt} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between">
                  <Label>Temperatura</Label>
                  <span className="font-mono text-xs">{f.temperature.toFixed(1)}</span>
                </div>
                <Slider className="mt-3" min={0} max={1} step={0.1} value={[f.temperature]} onValueChange={(v) => set("temperature", v[0] ?? 0)} />
              </div>
              <div>
                <Label>Máx. tokens</Label>
                <Input className="mt-1.5" type="number" min={64} max={8000} value={f.maxTokens} onChange={(e) => set("maxTokens", Number(e.target.value))} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="text-sm font-medium">Agente ativo</div>
                <div className="text-xs text-muted-foreground">Agentes inativos não são acionados pelos workflows.</div>
              </div>
              <Switch checked={f.status !== "inactive"} onCheckedChange={(v) => set("status", v ? "active" : "inactive")} />
            </div>
          </TabsContent>
          <TabsContent value="modelo" className="space-y-4 pt-3">
            <div>
              <Label>Modelo de IA</Label>
              <Select value={f.model} onValueChange={(v) => set("model", v)}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AI_MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label} <span className="text-muted-foreground">· {m.vendor} · {m.kind}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="flex items-center gap-1.5">
                <KeyRound className="size-3.5" /> Chave de API (referência no cofre)
              </Label>
              <div className="relative mt-1.5">
                <Input className="pr-10 font-mono text-xs" type={showKey ? "text" : "password"} value={f.apiKeyRef} onChange={(e) => set("apiKeyRef", e.target.value)} />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowKey((v) => !v)} aria-label="Mostrar chave">
                  {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">A chave real fica guardada de forma segura; aqui só vai a referência.</p>
              <FieldError message={errors.apiKeyRef} />
            </div>
            <div>
              <Label className="flex items-center gap-1.5">
                <Webhook className="size-3.5" /> Webhook do workflow n8n
              </Label>
              <Input className="mt-1.5 font-mono text-xs" value={f.webhookUrl} onChange={(e) => set("webhookUrl", e.target.value)} />
              <FieldError message={errors.webhookUrl} />
            </div>
          </TabsContent>
        </Tabs>
      </fieldset>
      <SheetFooter className="mt-4">
        <Button variant="outline" onClick={onClose}>
          {readOnly ? "Fechar" : "Cancelar"}
        </Button>
        {!readOnly && (
          <Button variant="glow" onClick={save}>
            Salvar configurações
          </Button>
        )}
      </SheetFooter>
    </>
  );
}
