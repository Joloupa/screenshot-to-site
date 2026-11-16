import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLATFORM_META } from "@/lib/mock-data";
import type { AgentStatus, ApprovalStatus, LogLevel, PlatformType } from "@/lib/types";
import { useAppStore } from "@/store/app-store";
import type { Permission } from "@/lib/rbac";
import { ROLE_LABELS } from "@/lib/rbac";

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="animate-fade-up">
        {eyebrow && <div className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">{eyebrow}</div>}
        <h1 className="text-2xl font-bold md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border bg-card text-card-foreground shadow-card", className)}>{children}</div>;
}

export function PanelHeader({ title, description, actions, icon }: { title: string; description?: string; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
      <div className="flex items-start gap-3">
        {icon && <div className="mt-0.5 text-primary">{icon}</div>}
        <div>
          <h3 className="text-[15px] font-semibold">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions}
    </div>
  );
}

export function StatusDot({ tone }: { tone: "success" | "warning" | "danger" | "muted" | "info" }) {
  const map = { success: "bg-success", warning: "bg-warning", danger: "bg-destructive", muted: "bg-muted-foreground", info: "bg-info" };
  return <span className={cn("inline-block size-2 rounded-full", map[tone], tone !== "muted" && "animate-pulse-dot")} />;
}

export function AgentStatusBadge({ status }: { status: AgentStatus }) {
  const cfg = {
    active: { label: "Ativo", v: "success" as const, dot: "success" as const },
    inactive: { label: "Inativo", v: "muted" as const, dot: "muted" as const },
    error: { label: "Erro", v: "danger" as const, dot: "danger" as const },
  }[status];
  return (
    <Badge variant={cfg.v} className="gap-1.5">
      <StatusDot tone={cfg.dot} />
      {cfg.label}
    </Badge>
  );
}

export const APPROVAL_LABELS: Record<ApprovalStatus, string> = {
  draft: "Rascunho",
  in_review: "Em revisão",
  approved: "Aprovado",
  rejected: "Rejeitado",
};

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const v = { draft: "muted", in_review: "warning", approved: "success", rejected: "danger" } as const;
  return <Badge variant={v[status]}>{APPROVAL_LABELS[status]}</Badge>;
}

export function LevelBadge({ level }: { level: LogLevel }) {
  const v = { info: "info", warning: "warning", error: "danger" } as const;
  return (
    <Badge variant={v[level]} className="font-mono text-[10px] uppercase tracking-wider">
      {level}
    </Badge>
  );
}

export function PlatformMark({ platform, className }: { platform: PlatformType; className?: string }) {
  const m = PLATFORM_META[platform];
  const isDarkText = platform === "mercadolivre" || platform === "amazon" || platform === "tiktok";
  return (
    <div
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold",
        platform === "instagram" ? "bg-instagram-gradient text-overlay-foreground" : m.color,
        platform !== "instagram" && (isDarkText ? "text-background" : "text-overlay-foreground"),
        platform === "mercadolivre" || platform === "amazon" ? "text-warning-foreground" : "",
        className,
      )}
    >
      {m.short}
    </div>
  );
}

export function AccessDenied({ permission }: { permission?: Permission }) {
  const { role } = useAppStore();
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Panel className="max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-warning-soft text-warning">
          <Lock className="size-5" />
        </div>
        <h2 className="text-lg font-semibold">Acesso restrito</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          O perfil <strong className="text-foreground">{role ? ROLE_LABELS[role] : "atual"}</strong> não tem permissão para esta área
          {permission ? "" : ""}. Peça a um administrador para ajustar seu papel.
        </p>
        <Button asChild className="mt-5" variant="outline">
          <Link to="/dashboard">Voltar ao painel</Link>
        </Button>
      </Panel>
    </div>
  );
}

export function Guard({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = useAppStore();
  if (!can(permission)) return <AccessDenied permission={permission} />;
  return <>{children}</>;
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">{icon}</div>
      <div className="font-semibold">{title}</div>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Sparkline({ data, className }: { data: number[]; className?: string }) {
  const w = 100;
  const h = 28;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * (h - 4) - 2}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-7 w-24 text-primary", className)} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function ScoreRing({ value, size = 64 }: { value: number; size?: number }) {
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const tone = value >= 75 ? "text-success" : value >= 55 ? "text-warning" : "text-destructive";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} className="stroke-muted" strokeWidth="6" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          className={cn("transition-all duration-700", tone)}
          stroke="currentColor"
          strokeWidth="6"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold">{value}</div>
    </div>
  );
}
