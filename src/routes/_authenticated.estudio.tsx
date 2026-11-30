import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Check,
  CloudOff,
  FilePlus2,
  FolderOpen,
  History,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  SendHorizonal,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ApprovalBadge, Guard, PageHeader, Panel, PanelHeader } from "@/components/app/common";
import { AgentRun, type RunStep } from "@/components/app/agent-run";
import { FieldError } from "@/components/app/auth-layout";
import { RichEditor } from "@/components/studio/rich-editor";
import { HashtagInput } from "@/components/studio/hashtag-input";
import { MediaManager } from "@/components/studio/media-manager";
import { ChannelPreview } from "@/components/studio/channel-preview";
import { useAppStore } from "@/store/app-store";
import { generateCampaign } from "@/lib/generator";
import { CAPTION_LIMITS, CHANNEL_LABELS } from "@/lib/compliance";
import { fmtDateTime, sleep, streamText, timeAgo, uid } from "@/lib/sim";
import { cn } from "@/lib/utils";
import type { AuditEvent, Channel, Content, Objective, ProductResult, Tone } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/estudio")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined; produto?: string | undefined } => ({
    id: typeof s["id"] === "string" ? s["id"] : undefined,
    produto: typeof s["produto"] === "string" ? s["produto"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Estúdio de criação — Venda Inteligente com IA" },
      { name: "description", content: "Configure a campanha, gere conteúdo com IA, edite e visualize como ficará em cada rede." },
      { property: "og:title", content: "Estúdio de criação — Venda Inteligente com IA" },
      { property: "og:description", content: "Crie campanhas com agentes de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Guard permission="content.view">
      <StudioRoute />
    </Guard>
  ),
});

const TONES: Tone[] = ["Persuasivo", "Educativo", "Humorado", "Inspirador", "Urgente"];
const OBJECTIVES: Objective[] = ["Vendas", "Engajamento", "Leads"];
const CHANNELS = Object.keys(CHANNEL_LABELS) as Channel[];

function StudioRoute() {
  const { id, produto } = Route.useSearch();
  const { contents } = useAppStore();
  const [nonce, setNonce] = useState(0);
  const initial = id ? contents.find((c) => c.id === id) : undefined;
  return <Studio key={id ?? `new-${nonce}`} initial={initial} productId={produto} onNew={() => setNonce((n) => n + 1)} />;
}

function ev(type: AuditEvent["type"], actor: string, message: string): AuditEvent {
  return { id: uid("ev"), type, actor, message, createdAt: new Date().toISOString() };
}

function Studio({ initial, productId, onNew }: { initial: Content | undefined; productId: string | undefined; onNew: () => void }) {
  const store = useAppStore();
  const { currentUser, researches, accounts, can, upsertContent, submitForReview, addLog } = store;
  const navigate = useNavigate();

  const products = useMemo(() => {
    const map = new Map<string, ProductResult>();
    researches.forEach((r) => r.results.forEach((p) => map.set(p.id, p)));
    return Array.from(map.values());
  }, [researches]);

  const [draft, setDraft] = useState<Content>(() => {
    if (initial) return initial;
    const prod = products.find((p) => p.id === productId);
    const now = new Date().toISOString();
    return {
      id: uid("ct"),
      params: {
        title: prod ? `Campanha — ${prod.name}` : "",
        productId: prod?.id ?? null,
        tone: "Persuasivo",
        audience: "",
        objective: "Vendas",
        cta: "",
        brandGuidelines: "",
      },
      caption: "",
      script: "",
      hashtags: [],
      media: prod ? [{ id: uid("md"), url: prod.image, kind: "image", name: `${prod.name}.jpg`, origin: "ai" }] : [],
      channel: "instagram_reels",
      status: "draft",
      rejectionReason: null,
      versions: [],
      audit: [ev("created", currentUser?.name ?? "Sistema", "Criou a campanha")],
      createdBy: currentUser?.id ?? "",
      createdAt: now,
      updatedAt: now,
    };
  });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(initial ? "saved" : "idle");
  const [savedAt, setSavedAt] = useState<string | null>(initial?.updatedAt ?? null);
  const [generating, setGenerating] = useState(false);
  const [steps, setSteps] = useState<RunStep[]>([]);
  const [errors, setErrors] = useState<{ title?: string; audience?: string; caption?: string }>({});
  const [drafts, setDrafts] = useState(false);
  const [tab, setTab] = useState("legenda");
  const skipSave = useRef(true);

  const readOnly = !can("content.create") || draft.status === "in_review" || draft.status === "approved";
  const actor = currentUser?.name ?? "Sistema";

  // Sincroniza mudanças de status/auditoria feitas por outras telas (ex.: aprovação)
  const stored = store.contents.find((c) => c.id === draft.id);
  useEffect(() => {
    if (!stored) return;
    if (stored.status !== draft.status || stored.audit.length !== draft.audit.length || stored.versions.length !== draft.versions.length) {
      skipSave.current = true;
      setDraft((d) => ({ ...d, status: stored.status, audit: stored.audit, versions: stored.versions, rejectionReason: stored.rejectionReason }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored?.status, stored?.audit.length, stored?.versions.length]);

  // Salvamento automático
  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    if (generating || readOnly) return;
    const hasContent = draft.params.title.trim() || draft.caption.trim() || draft.script.trim();
    if (!hasContent) return;
    setSaveState("saving");
    const t = setTimeout(() => {
      upsertContent(draft);
      setSaveState("saved");
      setSavedAt(new Date().toISOString());
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, generating]);

  const set = <K extends keyof Content>(k: K, v: Content[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setParam = <K extends keyof Content["params"]>(k: K, v: Content["params"][K]) => setDraft((d) => ({ ...d, params: { ...d.params, [k]: v } }));
  const product = products.find((p) => p.id === draft.params.productId);

  async function generate(feedback?: string | null) {
    const e: typeof errors = {};
    if (!draft.params.title.trim()) e.title = "Dê um título para a campanha.";
    if (!draft.params.audience.trim()) e.audience = "Descreva o público-alvo.";
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Preencha os parâmetros obrigatórios");
      return;
    }
    setGenerating(true);
    setTab("legenda");
    const plan: RunStep[] = [
      { agent: "Agente Analista", label: "Lendo insights do produto e do público", state: "pending" },
      { agent: "Agente de Conteúdo · GPT-4o", label: feedback ? "Reescrevendo legenda com a orientação do revisor" : "Escrevendo legenda", state: "pending" },
      { agent: "Agente de Conteúdo · GPT-4o", label: "Criando roteiro de vídeo curto", state: "pending" },
      { agent: "Agente de Conteúdo", label: "Selecionando hashtags e CTAs", state: "pending" },
      { agent: "Agente de Vídeo", label: "Separando mídias sugeridas", state: "pending" },
    ];
    setSteps(plan);
    const mark = (i: number, state: RunStep["state"], detail?: string) =>
      setSteps((s) => s.map((x, j) => (j === i ? { ...x, state, ...(detail ? { detail } : {}) } : x)));
    const out = generateCampaign(draft.params, product?.name ?? draft.params.title, feedback);
    const t0 = Date.now();

    mark(0, "running");
    await sleep(900);
    mark(0, "done", "0,9s");
    mark(1, "running");
    set("caption", "");
    await streamText(out.caption, (p) => set("caption", p), { speed: 16 });
    mark(1, "done");
    mark(2, "running");
    setTab("roteiro");
    set("script", "");
    await streamText(out.script, (p) => set("script", p), { speed: 12 });
    mark(2, "done");
    mark(3, "running");
    await sleep(600);
    setDraft((d) => ({ ...d, hashtags: out.hashtags, params: { ...d.params, cta: d.params.cta || (out.caption.split("\n").at(-1) ?? "").replace(/\*/g, "") } }));
    mark(3, "done");
    mark(4, "running");
    await sleep(700);
    setDraft((d) =>
      d.media.length || !product ? d : { ...d, media: [{ id: uid("md"), url: product.image, kind: "image", name: `${product.name}.jpg`, origin: "ai" }] },
    );
    mark(4, "done");
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    setDraft((d) => ({
      ...d,
      status: "draft",
      versions: [
        ...d.versions,
        { id: uid("v"), number: d.versions.length + 1, caption: d.caption, script: d.script, hashtags: out.hashtags, changedBy: "Agente de Conteúdo", note: feedback ? "Refação pós-revisão" : "Geração por IA", createdAt: new Date().toISOString() },
      ],
      audit: [...d.audit, ev("agent", "Agente de Conteúdo", `${feedback ? "Refez" : "Gerou"} legenda, roteiro e hashtags (GPT-4o, ${secs}s)`)],
    }));
    addLog({ agentId: "ag_content", level: "info", message: `Campanha '${draft.params.title}' gerada`, statusCode: 200, executionMs: Date.now() - t0, workflow: "gerar-campanha", payload: { content_id: draft.id, tone: draft.params.tone } });
    setGenerating(false);
    toast.success("Campanha gerada! Revise e ajuste o que quiser.");
  }

  function saveVersionNow() {
    setDraft((d) => ({
      ...d,
      versions: [...d.versions, { id: uid("v"), number: d.versions.length + 1, caption: d.caption, script: d.script, hashtags: d.hashtags, changedBy: actor, note: "Versão salva manualmente", createdAt: new Date().toISOString() }],
      audit: [...d.audit, ev("edited", actor, `Salvou a versão ${d.versions.length + 1}`)],
    }));
    toast.success("Versão salva no histórico");
  }

  function submit() {
    if (!draft.caption.trim()) {
      setErrors({ caption: "Gere ou escreva a legenda antes de enviar." });
      return;
    }
    upsertContent(draft);
    submitForReview(draft.id);
    toast.success("Enviado para revisão", { description: "O revisor será notificado." });
  }

  function reopen() {
    setDraft((d) => ({ ...d, status: "draft", audit: [...d.audit, ev("edited", actor, "Reabriu o conteúdo para edição")] }));
  }

  const account = (() => {
    const platform = draft.channel.startsWith("instagram") ? "instagram" : draft.channel === "youtube_shorts" ? "youtube" : "tiktok";
    const a = accounts.find((x) => x.platform === platform && x.status === "connected");
    return a?.accountName ?? "@suamarca";
  })();

  return (
    <div>
      <PageHeader
        eyebrow="Módulo 05 · Estúdio"
        title={draft.params.title || "Nova campanha"}
        actions={
          <>
            <SaveIndicator state={saveState} savedAt={savedAt} />
            <Button variant="outline" onClick={() => setDrafts(true)}>
              <FolderOpen /> Rascunhos
            </Button>
            {can("content.create") && (
              <Button
                variant="outline"
                onClick={() => {
                  onNew();
                  navigate({ to: "/estudio", search: { id: undefined, produto: undefined } });
                }}
              >
                <FilePlus2 /> Novo
              </Button>
            )}
            {!readOnly && (
              <Button variant="glow" onClick={submit} disabled={generating}>
                <SendHorizonal /> Enviar para revisão
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <ApprovalBadge status={draft.status} />
        <span className="text-xs text-muted-foreground">
          {draft.versions.length} versões · criado {timeAgo(draft.createdAt)}
        </span>
      </div>

      {draft.status === "rejected" && draft.rejectionReason && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive-soft p-4 sm:flex-row sm:items-center">
          <AlertTriangle className="size-5 shrink-0 text-destructive" />
          <div className="flex-1 text-sm">
            <div className="font-semibold text-destructive">Conteúdo rejeitado pelo revisor</div>
            <div className="mt-0.5">{draft.rejectionReason}</div>
          </div>
          {can("content.create") && (
            <Button variant="glow" size="sm" onClick={() => generate(draft.rejectionReason)} disabled={generating}>
              <Wand2 /> Refazer com IA
            </Button>
          )}
        </div>
      )}
      {readOnly && can("content.create") && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border bg-warning-soft p-4 text-sm text-warning">
          <Lock className="size-4 shrink-0" />
          <span className="flex-1">{draft.status === "approved" ? "Conteúdo aprovado — edição bloqueada." : "Em revisão — edição bloqueada até a decisão do revisor."}</span>
          <Button size="sm" variant="outline" onClick={reopen}>
            Reabrir para edição
          </Button>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)_340px]">
        {/* Parâmetros */}
        <Panel className="h-fit">
          <PanelHeader title="Parâmetros da campanha" description="Defina antes de gerar" />
          <fieldset disabled={readOnly || generating} className="space-y-4 p-5">
            <div>
              <Label>Título *</Label>
              <Input className="mt-1.5" value={draft.params.title} onChange={(e) => setParam("title", e.target.value)} aria-invalid={!!errors.title} placeholder="Ex.: Fone ANC — Black Friday" />
              <FieldError message={errors.title} />
            </div>
            <div>
              <Label>Produto</Label>
              <Select value={draft.params.productId ?? "none"} onValueChange={(v) => setParam("productId", v === "none" ? null : v)}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem produto vinculado</SelectItem>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tom de voz</Label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setParam("tone", t)}
                    className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", draft.params.tone === t ? "border-primary bg-primary-soft text-foreground" : "text-muted-foreground hover:border-primary/40")}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Objetivo</Label>
              <div className="mt-1.5 grid grid-cols-3 rounded-lg border p-0.5">
                {OBJECTIVES.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setParam("objective", o)}
                    className={cn("rounded-md py-1.5 text-xs font-medium", draft.params.objective === o ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Público-alvo *</Label>
              <Textarea className="mt-1.5" rows={2} value={draft.params.audience} onChange={(e) => setParam("audience", e.target.value)} aria-invalid={!!errors.audience} placeholder="Ex.: Mulheres 25–40 que treinam em casa" />
              <FieldError message={errors.audience} />
            </div>
            <div>
              <Label>CTA</Label>
              <Input className="mt-1.5" value={draft.params.cta} onChange={(e) => setParam("cta", e.target.value)} placeholder="Ex.: Toque no link da bio" />
            </div>
            <div>
              <Label>Diretrizes de marca</Label>
              <Textarea className="mt-1.5" rows={3} value={draft.params.brandGuidelines} onChange={(e) => setParam("brandGuidelines", e.target.value)} placeholder="Ex.: Tom próximo. Evitar: barato, imperdível" />
              <p className="mt-1 text-[11px] text-muted-foreground">Use “Evitar:” seguido de termos para a checagem automática.</p>
            </div>
            <div>
              <Label>Canal principal</Label>
              <Select value={draft.channel} onValueChange={(v) => set("channel", v as Channel)}>
                <SelectTrigger className="mt-1.5 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CHANNEL_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="glow" className="h-11 w-full" onClick={() => generate()} disabled={generating}>
              {generating ? <Loader2 className="animate-spin" /> : <Sparkles />} Gerar Campanha
            </Button>
          </fieldset>
        </Panel>

        {/* Editor */}
        <div className="min-w-0 space-y-4">
          {steps.length > 0 && (generating || steps.every((s) => s.state === "done")) && (
            <Panel className={cn("p-5", !generating && "opacity-80")}>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                {generating ? <Loader2 className="size-4 animate-spin text-primary" /> : <Check className="size-4 text-success" />}
                {generating ? "Agentes trabalhando…" : "Geração concluída"}
              </div>
              <AgentRun steps={steps} />
            </Panel>
          )}
          <Panel>
            <Tabs value={tab} onValueChange={setTab}>
              <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
                <TabsList>
                  <TabsTrigger value="legenda">Legenda</TabsTrigger>
                  <TabsTrigger value="roteiro">Roteiro</TabsTrigger>
                  <TabsTrigger value="midias">Mídias ({draft.media.length})</TabsTrigger>
                </TabsList>
                {!readOnly && (
                  <Button size="sm" variant="ghost" onClick={saveVersionNow} disabled={generating}>
                    <Save /> Salvar versão
                  </Button>
                )}
              </div>
              <div className="p-4">
                <TabsContent value="legenda" className="mt-0 space-y-4">
                  <RichEditor label="Legenda" value={draft.caption} onChange={(v) => set("caption", v)} readOnly={readOnly || generating} limit={CAPTION_LIMITS[draft.channel]} />
                  <FieldError message={errors.caption} />
                  <div>
                    <Label className="mb-1.5 block">Hashtags</Label>
                    <HashtagInput value={draft.hashtags} onChange={(v) => set("hashtags", v)} readOnly={readOnly} />
                  </div>
                </TabsContent>
                <TabsContent value="roteiro" className="mt-0">
                  <RichEditor label="Roteiro" value={draft.script} onChange={(v) => set("script", v)} readOnly={readOnly || generating} minHeight={260} />
                </TabsContent>
                <TabsContent value="midias" className="mt-0">
                  <MediaManager
                    value={draft.media}
                    onChange={(m) => set("media", m)}
                    readOnly={readOnly}
                    onAgent={() => addLog({ agentId: "ag_video", level: "info", message: "Gerando cena vertical 9:16", statusCode: 202, executionMs: 2200, workflow: "gerar-video", payload: { content_id: draft.id } })}
                  />
                </TabsContent>
              </div>
            </Tabs>
          </Panel>
        </div>

        {/* Preview */}
        <Panel className="h-fit xl:sticky xl:top-20">
          <PanelHeader title="Pré-visualização" description="Como o post aparece no canal" />
          <div className="p-4">
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg border p-0.5">
              {CHANNELS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set("channel", c)}
                  className={cn("rounded-md px-2 py-1.5 text-[11px] font-medium", draft.channel === c ? "bg-primary-soft text-foreground" : "text-muted-foreground")}
                >
                  {CHANNEL_LABELS[c]}
                </button>
              ))}
            </div>
            <ChannelPreview channel={draft.channel} caption={draft.caption || "Sua legenda aparece aqui…"} hashtags={draft.hashtags} media={draft.media} account={account} />
          </div>
        </Panel>
      </div>

      <DraftsSheet open={drafts} onOpenChange={setDrafts} current={draft} onRestore={(v) => {
        setDraft((d) => ({ ...d, caption: v.caption, script: v.script, hashtags: v.hashtags, audit: [...d.audit, ev("edited", actor, `Restaurou a versão ${v.number}`)] }));
        toast.success(`Versão ${v.number} restaurada`);
      }} readOnly={readOnly} />
    </div>
  );
}

function SaveIndicator({ state, savedAt }: { state: "idle" | "saving" | "saved"; savedAt: string | null }) {
  return (
    <div className="flex items-center gap-1.5 px-2 text-xs text-muted-foreground" aria-live="polite">
      {state === "saving" ? (
        <>
          <Loader2 className="size-3.5 animate-spin text-primary" /> Salvando...
        </>
      ) : state === "saved" ? (
        <>
          <Check className="size-3.5 text-success" /> Todas as alterações salvas{savedAt ? ` · ${timeAgo(savedAt)}` : ""}
        </>
      ) : (
        <>
          <CloudOff className="size-3.5" /> Ainda não salvo
        </>
      )}
    </div>
  );
}

function DraftsSheet({
  open,
  onOpenChange,
  current,
  onRestore,
  readOnly,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  current: Content;
  onRestore: (v: Content["versions"][number]) => void;
  readOnly: boolean;
}) {
  const { contents } = useAppStore();
  const navigate = useNavigate();
  const list = [...contents].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Rascunhos e versões</SheetTitle>
          <SheetDescription>Tudo é salvo automaticamente. Abra outro conteúdo ou recupere uma versão anterior.</SheetDescription>
        </SheetHeader>
        <div className="space-y-6 px-4 pb-6">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <History className="size-4 text-primary" /> Versões deste conteúdo
            </div>
            {current.versions.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma versão ainda.</p>
            ) : (
              <ul className="space-y-2">
                {[...current.versions].reverse().map((v) => (
                  <li key={v.id} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium">
                        v{v.number} · {v.note}
                      </div>
                      {!readOnly && (
                        <Button size="sm" variant="ghost" className="h-7" onClick={() => onRestore(v)}>
                          <RotateCcw /> Restaurar
                        </Button>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {v.changedBy} · {fmtDateTime(v.createdAt)}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{v.caption.replace(/[#*]/g, "")}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <div className="mb-2 text-sm font-semibold">Todos os conteúdos</div>
            <ul className="space-y-1.5">
              {list.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => {
                      onOpenChange(false);
                      navigate({ to: "/estudio", search: { id: c.id, produto: undefined } });
                    }}
                    className={cn("flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left hover:border-primary/50", c.id === current.id && "border-primary")}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{c.params.title || "Sem título"}</div>
                      <div className="text-[11px] text-muted-foreground">editado {timeAgo(c.updatedAt)}</div>
                    </div>
                    <ApprovalBadge status={c.status} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
