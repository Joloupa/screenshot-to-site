import type { ReactNode } from "react";
import { Bot, LineChart, PenSquare, Search, Send, Video } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/store/theme";

const AGENTS = [
  { icon: Search, label: "Pesquisa" },
  { icon: LineChart, label: "Analista" },
  { icon: PenSquare, label: "Conteúdo" },
  { icon: Video, label: "Vídeo" },
  { icon: Send, label: "Publicador" },
  { icon: Bot, label: "Analytics" },
];

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string | undefined; children: ReactNode }) {
  const { theme, toggle } = useTheme();
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden border-r bg-sidebar lg:block">
        <div className="absolute inset-0 bg-grid" />
        <div className="absolute inset-0 bg-hero" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Logo />
          <div className="max-w-lg">
            <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-primary">6 agentes · 1 fluxo</div>
            <h2 className="text-4xl font-bold leading-[1.1] xl:text-5xl">
              Da pesquisa ao post publicado, <span className="text-gradient-primary">sem perder o controle.</span>
            </h2>
            <p className="mt-4 text-muted-foreground">
              Agentes de IA encontram produtos em alta, escrevem a campanha e publicam — você revisa e aprova cada passo.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-2">
              {AGENTS.map((a, i) => (
                <div
                  key={a.label}
                  className="flex items-center gap-2 rounded-xl border bg-card/70 px-3 py-2.5 text-sm backdrop-blur animate-fade-up"
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  <a.icon className="size-4 text-primary" />
                  {a.label}
                </div>
              ))}
            </div>
          </div>
          <div className="font-mono text-[11px] text-muted-foreground">Ambiente de demonstração · dados simulados</div>
        </div>
      </div>

      <div className="relative flex items-center justify-center px-5 py-12">
        <Button variant="ghost" size="icon" onClick={toggle} className="absolute right-4 top-4" aria-label="Alternar tema">
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
        <div className="w-full max-w-[400px] animate-fade-up">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function FieldError({ message, id }: { message?: string | undefined; id?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}
