import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/app/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAppStore } from "@/store/app-store";
import { sleep } from "@/lib/sim";
import { ROLE_LABELS } from "@/lib/rbac";
import { SEED_USERS } from "@/lib/mock-data";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar — Venda Inteligente com IA" },
      { name: "description", content: "Acesse sua conta da plataforma Venda Inteligente com IA." },
      { property: "og:title", content: "Entrar — Venda Inteligente com IA" },
      { property: "og:description", content: "Acesse o painel de automação de marketing com agentes de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

const DEMO = SEED_USERS.filter((u) => u.active);

function LoginPage() {
  const { login, currentUser, hydrated } = useAppStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hydrated && currentUser) navigate({ to: "/dashboard", replace: true });
  }, [hydrated, currentUser, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Preencha e-mail e senha.");
      return;
    }
    setLoading(true);
    await sleep(700);
    const r = login(email, password);
    setLoading(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    toast.success(`Bem-vindo(a), ${r.user.name.split(" ")[0]}!`);
    navigate({ to: "/dashboard" });
  }

  return (
    <AuthLayout title="Entrar na sua conta" subtitle="Gerencie seus agentes, campanhas e publicações.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2.5 text-sm font-medium text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            {error}
          </div>
        )}
        <div>
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" className="mt-1.5 h-11" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Senha</Label>
            <Link to="/esqueci-senha" className="text-xs font-medium text-primary hover:underline">
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="h-11 pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
            />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={show ? "Ocultar senha" : "Mostrar senha"}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} /> Manter conectado
        </label>
        <Button type="submit" variant="glow" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} Entrar
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Não tem conta?{" "}
        <Link to="/cadastro" className="font-semibold text-primary hover:underline">
          Criar conta
        </Link>
      </p>

      <div className="mt-8 rounded-xl border bg-surface p-4">
        <div className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Contas de demonstração · senha 123456</div>
        <div className="grid grid-cols-2 gap-2">
          {DEMO.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                setEmail(u.email);
                setPassword("123456");
                setError(null);
              }}
              className="rounded-lg border bg-card px-3 py-2 text-left transition-colors hover:border-primary/50"
            >
              <div className="text-xs font-semibold">{ROLE_LABELS[u.role]}</div>
              <div className="truncate text-[11px] text-muted-foreground">{u.email}</div>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
