import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FilePlus2,
  Loader2,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  CalendarClock,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ApprovalBadge, EmptyState, Guard, PageHeader, Panel, PanelHeader } from "@/components/app/common";
import { FieldError } from "@/components/app/auth-layout";
import { ChannelPreview } from "@/components/studio/channel-preview";
import { useAppStore } from "@/store/app-store";
import { CHANNEL_LABELS, complianceScore, runCompliance, validateRejection, type ComplianceCheck } from "@/lib/compliance";
import { mdToHtml } from "@/lib/markdown";
import { fmtDateTime, sleep, timeAgo } from "@/lib/sim";
import { cn } from "@/lib/utils";
import type { ApprovalStatus, AuditEvent, Content } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/aprovacoes")({
  validateSearch: (s: Record<string, unknown>): { id?: string | undefined } => ({ id: typeof s["id"] === "string" ? s["id"] : undefined }),
  head: () => ({
    meta: [
      { title: "Aprovações — Venda Inteligente com IA" },
      { name: "description", content: "Revise conformidade, aprove ou rejeite conteúdos e acompanhe o histórico de versões." },
      { property: "og:title", content: "Aprovações — Venda Inteligente com IA" },
      { property: "og:description", content: "Workflow de aprovação humana antes da publicação." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Guard permission="approvals.view">
      <ApprovalsPage />
    </Guard>
  ),
});

function ApprovalsPage() {
  const { id } = Route.useSearch();
  const { contents } = useAppStore();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<ApprovalStatus | "all">("in_review");
  const list = contents.filter((c) => (filter === "all" ? c.status !== "draft" : c.status === filter)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const selected = contents.find((c) => c.id === id) ?? list[0];
  const count = (s: ApprovalStatus) => contents.filter((c) => c.status === s).length;

  return (
    <div>
      <PageHeader eyebrow="Módulo 06 · Gatekeeper" title="Aprovações" description="Nada é publicado sem passar por aqui. Confira a checagem automática e decida." />
      <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <Panel className="h-fit overflow-hidden">
          <div className="border-b p-3">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as ApprovalStatus | "all")}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="in_review" className="text-xs">
                  Revisão {count("in_review")}
                </TabsTrigger>
                <TabsTrigger value="approved" className="text-xs">
                  Aprov. {count("approved")}
                </TabsTrigger>
                <TabsTrigger value="rejected" className="text-xs">
                  Rejeit. {count("rejected")}
                </TabsTrigger>
                <TabsTrigger value="all" className="text-xs">
                  Todos
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {list.length === 0 ? (
            <EmptyState icon={<ClipboardCheck className="size-5" />} title="Fila vazia" description="Nenhum conteúdo neste status." />
          ) : (
            <ul className="max-h-[640px] divide-y overflow-y-auto">
              {list.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => navigate({ to: "/aprovacoes", search: { id: c.id } })}
                    className={cn("flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-surface", selected?.id === c.id && "bg-surface")}
                  >
                    {c.media[0] ? <img src={c.media[0].url} alt="" className="size-12 shrink-0 rounded-lg object-cover" loading="lazy" /> : <div className="size-12 shrink-0 rounded-lg bg-muted" />}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{c.params.title}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {CHANNEL_LABELS[c.channel]} · {timeAgo(c.updatedAt)}
                      </div>
                      <div className="mt-1">
                        <ApprovalBadge status={c.status} />
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {selected ? <ReviewDetail key={selected.id} content={selected} /> : <Panel><EmptyState icon={<ClipboardCheck className="size-5" />} title="Selecione um conteúdo" /></Panel>}
      </div>
    </div>
  );
}

function ReviewDetail({ content }: { content: Content }) {
  const { can, decide, addAudit, accounts } = useAppStore();
  const [checks, setChecks] = useState<(ComplianceCheck & { loading?: boolean })[]>([]);
  const [checking, setChecking] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [comment, setComment] = useState("");

  async function runChecks() {
    setChecking(true);
    const result = runCompliance({ caption: content.caption, script: content.script, hashtags: content.hashtags, channel: content.channel, brandGuidelines: content.params.brandGuidelines });
    setChecks(result.map((c) => ({ ...c, loading: true })));
    for (let i = 0; i < result.length; i++) {
      await sleep(280);
      setChecks((s) => s.map((c, j) => (j === i ? { ...c, loading: false } : c)));
    }
    setChecking(false);
  }

  useEffect(() => {
    runChecks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content.id, content.caption, content.hashtags.join(",")]);

  const done = checks.length > 0 && !checking;
  const score = done ? complianceScore(checks) : null;
  const fails = checks.filter((c) => c.status === "fail").length;
  const canDecide = can("approvals.decide") && content.status === "in_review";

  function approve() {
    decide(content.id, "approved", comment.trim());
    setComment("");
    setApproveOpen(false);
    toast.success("Publicação aprovada", { description: "Já pode ser publicada ou agendada." });
  }

  function reject() {
    const err = validateRejection(reason);
    setReasonError(err);
    if (err) return;
    decide(content.id, "rejected", reason.trim());
    setRejectOpen(false);
    setReason("");
    toast("Conteúdo rejeitado", { description: "O agente e o autor receberam a orientação." });
  }

  const platform = content.channel.startsWith("instagram") ? "instagram" : content.channel === "youtube_shorts" ? "youtube" : "tiktok";
  const account = accounts.find((a) => a.platform === platform)?.accountName ?? "@suamarca";

  return (
    <div className="min-w-0 space-y-4">
      <Panel className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">{content.params.title}</h2>
              <ApprovalBadge status={content.status} />
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {CHANNEL_LABELS[content.channel]} · tom {content.params.tone} · objetivo {content.params.objective}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/estudio" search={{ id: content.id, produto: undefined }}>
                <Edit3 /> Abrir no estúdio
              </Link>
            </Button>
            {content.status === "approved" && can("publish.view") && (
              <Button variant="soft" size="sm" asChild>
                <Link to="/publicacoes">
                  <CalendarClock /> Publicar / agendar
                </Link>
              </Button>
            )}
          </div>
        </div>
        {content.status === "rejected" && content.rejectionReason && (
          <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive-soft p-3 text-sm">
            <span className="font-semibold text-destructive">Motivo da rejeição: </span>
            {content.rejectionReason}
          </div>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Panel>
            <PanelHeader
              title="Checagem de qualidade e conformidade"
              icon={score !== null && fails === 0 ? <ShieldCheck className="size-4" /> : <ShieldAlert className="size-4" />}
              actions={
                <div className="flex items-center gap-2">
                  {score !== null && (
                    <span className={cn("rounded-md px-2 py-1 font-mono text-xs font-semibold", score >= 85 ? "bg-success-soft text-success" : score >= 60 ? "bg-warning-soft text-warning" : "bg-destructive-soft text-destructive")}>
                      {score}/100
                    </span>
                  )}
                  <Button size="sm" variant="ghost" onClick={runChecks} disabled={checking}>
                    {checking ? <Loader2 className="animate-spin" /> : null} Rechecar
                  </Button>
                </div>
              }
            />
            <ul className="divide-y">
              {checks.map((c) => (
                <li key={c.id} className="flex items-start gap-3 px-5 py-3">
                  {c.loading ? (
                    <Loader2 className="mt-0.5 size-4 animate-spin text-muted-foreground" />
                  ) : c.status === "pass" ? (
                    <CheckCircle2 className="mt-0.5 size-4 text-success" />
                  ) : c.status === "warn" ? (
                    <AlertTriangle className="mt-0.5 size-4 text-warning" />
                  ) : (
                    <XCircle className="mt-0.5 size-4 text-destructive" />
                  )}
                  <div>
                    <div className="text-sm font-medium">{c.label}</div>
                    <div className="text-xs text-muted-foreground">{c.loading ? "Analisando…" : c.detail}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <Tabs defaultValue="conteudo">
              <div className="border-b px-4 py-3">
                <TabsList>
                  <TabsTrigger value="conteudo">Conteúdo</TabsTrigger>
                  <TabsTrigger value="historico">Histórico ({content.audit.length})</TabsTrigger>
                  <TabsTrigger value="versoes">Versões ({content.versions.length})</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="conteudo" className="mt-0 space-y-4 p-5">
                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Legenda</div>
                  <div className="rich-content rounded-xl border bg-surface p-4 text-sm" dangerouslySetInnerHTML={{ __html: mdToHtml(content.caption) }} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {content.hashtags.map((h) => (
                    <span key={h} className="rounded-md bg-info-soft px-2 py-0.5 text-xs text-info">
                      {h}
                    </span>
                  ))}
                </div>
                <div>
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Roteiro</div>
                  <div className="rich-content rounded-xl border bg-surface p-4 text-sm" dangerouslySetInnerHTML={{ __html: mdToHtml(content.script) }} />
                </div>
              </TabsContent>
              <TabsContent value="historico" className="mt-0 p-5">
                <Timeline events={content.audit} />
                <div className="mt-5 flex gap-2">
                  <Textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Adicionar comentário para o autor…" />
                  <Button
                    variant="outline"
                    className="self-end"
                    disabled={!comment.trim()}
                    onClick={() => {
                      addAudit(content.id, "comment", comment.trim());
                      setComment("");
                      toast.success("Comentário registrado");
                    }}
                  >
                    <Send />
                  </Button>
                </div>
              </TabsContent>
              <TabsContent value="versoes" className="mt-0 p-5">
                <VersionCompare content={content} />
              </TabsContent>
            </Tabs>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel className="p-4">
            <ChannelPreview channel={content.channel} caption={content.caption} hashtags={content.hashtags} media={content.media} account={account} />
          </Panel>
          {canDecide ? (
            <Panel className="space-y-2.5 p-4">
              <div className="text-sm font-semibold">Decisão do revisor</div>
              <Button variant="glow" className="h-11 w-full" disabled={!done} onClick={() => (fails > 0 ? setApproveOpen(true) : approve())}>
                <ThumbsUp /> Aprovar Publicação
              </Button>
              <Button variant="outline" className="h-11 w-full border-destructive/40 text-destructive hover:bg-destructive-soft hover:text-destructive" onClick={() => setRejectOpen(true)}>
                <ThumbsDown /> Rejeitar Conteúdo
              </Button>
            </Panel>
          ) : (
            content.status === "in_review" && (
              <Panel className="p-4 text-xs text-muted-foreground">Seu perfil pode acompanhar a revisão, mas apenas Revisores e Administradores decidem.</Panel>
            )
          )}
        </div>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar conteúdo</DialogTitle>
            <DialogDescription>Explique o que precisa mudar. A orientação vai para o autor e para o Agente de Conteúdo refazer.</DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (reasonError) setReasonError(null);
            }}
            aria-invalid={!!reasonError}
            aria-label="Justificativa"
            placeholder="Ex.: Remover a promessa '100% garantido' e trocar o gancho por uma demonstração de uso."
          />
          {fails > 0 && (
            <button type="button" className="text-left text-xs font-medium text-primary hover:underline" onClick={() => setReason(checks.filter((c) => c.status === "fail").map((c) => `${c.label}: ${c.detail}`).join(". "))}>
              Usar os problemas da checagem automática
            </button>
          )}
          <FieldError message={reasonError ?? undefined} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={reject}>
              Confirmar rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aprovar mesmo com {fails} problema(s)?</DialogTitle>
            <DialogDescription>A checagem automática encontrou itens reprovados. Deixe um comentário justificando a aprovação.</DialogDescription>
          </DialogHeader>
          <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Justificativa da aprovação" aria-label="Justificativa da aprovação" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveOpen(false)}>
              Cancelar
            </Button>
            <Button variant="glow" disabled={!comment.trim()} onClick={approve}>
              Aprovar assim mesmo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const EVENT_ICON: Record<AuditEvent["type"], { icon: typeof Bot; cls: string }> = {
  created: { icon: FilePlus2, cls: "bg-muted text-muted-foreground" },
  generated: { icon: Bot, cls: "bg-primary-soft text-primary" },
  agent: { icon: Bot, cls: "bg-primary-soft text-primary" },
  edited: { icon: Edit3, cls: "bg-info-soft text-info" },
  submitted: { icon: Send, cls: "bg-warning-soft text-warning" },
  approved: { icon: ThumbsUp, cls: "bg-success-soft text-success" },
  rejected: { icon: ThumbsDown, cls: "bg-destructive-soft text-destructive" },
  comment: { icon: MessageSquare, cls: "bg-muted text-foreground" },
  published: { icon: CheckCircle2, cls: "bg-success-soft text-success" },
  scheduled: { icon: CalendarClock, cls: "bg-info-soft text-info" },
};

function Timeline({ events }: { events: AuditEvent[] }) {
  return (
    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-border">
      {[...events].reverse().map((e) => {
        const cfg = EVENT_ICON[e.type];
        return (
          <li key={e.id} className="relative flex gap-3">
            <div className={cn("z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card", cfg.cls)}>
              <cfg.icon className="size-3.5" />
            </div>
            <div className="pt-1">
              <div className="text-sm">
                <span className="font-semibold">{e.actor}</span> <span className="text-muted-foreground">·</span> {e.message}
              </div>
              <div className="font-mono text-[11px] text-muted-foreground">{fmtDateTime(e.createdAt)}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function VersionCompare({ content }: { content: Content }) {
  const versions = [
    ...content.versions,
    { id: "current", number: content.versions.length + 1, caption: content.caption, script: content.script, hashtags: content.hashtags, changedBy: "Atual", note: "Versão atual", createdAt: content.updatedAt },
  ];
  const [a, setA] = useState(versions.length > 1 ? (versions.at(-2)?.id ?? "current") : "current");
  const [b, setB] = useState("current");
  if (versions.length < 2) return <p className="text-sm text-muted-foreground">Apenas uma versão disponível.</p>;
  const va = versions.find((v) => v.id === a);
  const vb = versions.find((v) => v.id === b);
  if (!va || !vb) return null;
  const Picker = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-8 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {versions.map((v) => (
          <SelectItem key={v.id} value={v.id}>
            v{v.number} · {v.note}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {[
        [va, a, setA],
        [vb, b, setB],
      ].map(([v, val, setter], i) => {
        const ver = v as (typeof versions)[number];
        return (
          <div key={i} className="min-w-0 rounded-xl border p-3">
            <Picker value={val as string} onChange={setter as (v: string) => void} />
            <div className="mt-2 text-[11px] text-muted-foreground">
              {ver.changedBy} · {fmtDateTime(ver.createdAt)}
            </div>
            <div className="rich-content mt-2 text-xs" dangerouslySetInnerHTML={{ __html: mdToHtml(ver.caption) }} />
            <div className="mt-2 text-[11px] text-info">{ver.hashtags.join(" ")}</div>
          </div>
        );
      })}
    </div>
  );
}
