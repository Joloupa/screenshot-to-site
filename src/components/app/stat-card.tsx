import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Panel } from "./common";

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "default",
  className,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "warning";
  className?: string;
}) {
  return (
    <Panel className={cn("p-5 animate-fade-up", className)}>
      <div className="flex items-start justify-between">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        <div className={cn("flex size-8 items-center justify-center rounded-lg", tone === "warning" ? "bg-warning-soft text-warning" : "bg-primary-soft text-primary")}>
          {icon}
        </div>
      </div>
      <div className="mt-3 font-display text-[26px] font-bold leading-none tracking-tight">{value}</div>
      {hint && <div className="mt-2 text-xs text-muted-foreground">{hint}</div>}
    </Panel>
  );
}
