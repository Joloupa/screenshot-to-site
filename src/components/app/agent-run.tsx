import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RunStep {
  agent: string;
  label: string;
  state: "pending" | "running" | "done";
  detail?: string;
}

/** Visualização de pipeline de agentes (simula workflow n8n). */
export function AgentRun({ steps, className }: { steps: RunStep[]; className?: string }) {
  return (
    <ol className={cn("space-y-2.5", className)}>
      {steps.map((s, i) => (
        <li key={i} className="flex items-start gap-3 animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
          <div
            className={cn(
              "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px]",
              s.state === "done" && "border-transparent bg-success-soft text-success",
              s.state === "running" && "border-primary text-primary",
              s.state === "pending" && "text-muted-foreground",
            )}
          >
            {s.state === "done" ? <Check className="size-3.5" /> : s.state === "running" ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
          </div>
          <div className="min-w-0">
            <div className={cn("text-sm", s.state === "pending" ? "text-muted-foreground" : "font-medium")}>{s.label}</div>
            <div className="font-mono text-[11px] text-muted-foreground">
              {s.agent}
              {s.detail ? ` · ${s.detail}` : ""}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function StreamingCaret() {
  return <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-caret bg-primary" />;
}
