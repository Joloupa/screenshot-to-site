import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, LogOut, Menu, Moon, RotateCcw, ShieldCheck, Sun } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAppStore } from "@/store/app-store";
import { useTheme } from "@/store/theme";
import { ROLE_LABELS } from "@/lib/rbac";
import type { Role } from "@/lib/types";
import { NAV_GROUPS } from "./nav";
import { Logo } from "./logo";
import { StatusDot } from "./common";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { can, contents, agents } = useAppStore();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const pending = contents.filter((c) => c.status === "in_review").length;
  const agentErrors = agents.filter((a) => a.status === "error").length;

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((g) => {
        const items = g.items.filter((i) => can(i.permission));
        if (!items.length) return null;
        return (
          <div key={g.label}>
            <div className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{g.label}</div>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = pathname === item.to || pathname.startsWith(item.to + "/");
                const badge = item.to === "/aprovacoes" ? pending : item.to === "/agentes" ? agentErrors : 0;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      className={cn(
                        "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <item.icon className={cn("size-4", active ? "text-sidebar-primary" : "opacity-70")} />
                      <span className="flex-1">{item.label}</span>
                      {badge > 0 && (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                            item.to === "/agentes" ? "bg-destructive-soft text-destructive" : "bg-warning-soft text-warning",
                          )}
                        >
                          {badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  const { agents } = useAppStore();
  const active = agents.filter((a) => a.status === "active").length;
  return (
    <div className="m-3 rounded-xl border bg-surface p-3">
      <div className="flex items-center gap-2 text-xs font-medium">
        <StatusDot tone={active === agents.length ? "success" : "warning"} />
        {active}/{agents.length} agentes ativos
      </div>
      <div className="mt-1 font-mono text-[10px] text-muted-foreground">n8n · workflows sincronizados</div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const store = useAppStore();
  const { currentUser, role, simulatedRole, setSimulatedRole, logout, contents, can, resetDemo } = store;
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const pending = contents.filter((c) => c.status === "in_review").length;

  if (!currentUser || !role) return null;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar lg:flex">
        <div className="flex h-16 items-center border-b px-5">
          <Logo />
        </div>
        <SidebarNav />
        <SidebarFooter />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="flex w-72 flex-col bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <div className="flex h-16 items-center border-b px-5">
            <Logo />
          </div>
          <SidebarNav onNavigate={() => setOpen(false)} />
          <SidebarFooter />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl md:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu">
            <Menu className="size-5" />
          </Button>
          <div className="lg:hidden">
            <Logo compact />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-lg border bg-surface py-1 pl-3 pr-1 md:flex">
              <ShieldCheck className="size-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">Visualizar como</span>
              <Select value={simulatedRole ?? "__real"} onValueChange={(v) => setSimulatedRole(v === "__real" ? null : (v as Role))}>
                <SelectTrigger className="h-7 w-[170px] border-0 bg-background text-xs shadow-none" aria-label="Simular perfil">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__real">Meu perfil ({ROLE_LABELS[currentUser.role]})</SelectItem>
                  {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {can("approvals.view") && (
              <Button variant="ghost" size="icon" className="relative" asChild aria-label="Aprovações pendentes">
                <Link to="/aprovacoes" search={{ id: undefined }}>
                  <Bell className="size-4" />
                  {pending > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary font-mono text-[9px] font-bold text-primary-foreground">
                      {pending}
                    </span>
                  )}
                </Link>
              </Button>
            )}
            <Button variant="ghost" size="icon" onClick={toggle} aria-label="Alternar tema">
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent" aria-label="Menu do usuário">
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary-soft text-xs font-bold text-primary">{initials(currentUser.name)}</AvatarFallback>
                </Avatar>
                <div className="hidden text-left leading-tight sm:block">
                  <div className="text-sm font-semibold">{currentUser.name.split(" ")[0]}</div>
                  <div className="text-[11px] text-muted-foreground">{ROLE_LABELS[role]}</div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <div className="font-semibold">{currentUser.name}</div>
                  <div className="text-xs font-normal text-muted-foreground">{currentUser.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="px-2 py-1.5 md:hidden">
                  <div className="mb-1 text-xs text-muted-foreground">Visualizar como</div>
                  <Select value={simulatedRole ?? "__real"} onValueChange={(v) => setSimulatedRole(v === "__real" ? null : (v as Role))}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__real">Meu perfil</SelectItem>
                      {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <DropdownMenuItem
                  onClick={() => {
                    resetDemo();
                    toast.success("Dados de demonstração restaurados");
                  }}
                >
                  <RotateCcw className="size-4" /> Restaurar dados de demonstração
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => {
                    logout();
                    toast("Sessão encerrada");
                    navigate({ to: "/login" });
                  }}
                >
                  <LogOut className="size-4" /> Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {simulatedRole && (
          <div className="flex items-center justify-center gap-2 border-b bg-warning-soft px-4 py-1.5 text-xs text-warning">
            <ShieldCheck className="size-3.5" />
            Simulando perfil <strong>{ROLE_LABELS[simulatedRole]}</strong> — menus e ações refletem este papel.
            <button className="underline underline-offset-2" onClick={() => setSimulatedRole(null)}>
              Voltar ao meu perfil
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
