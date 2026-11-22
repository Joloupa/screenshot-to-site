import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout, FieldError } from "@/components/app/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkResetToken } from "@/lib/auth-rules";
import { sleep } from "@/lib/sim";
import { useAppStore } from "@/store/app-store";

export const Route = createFileRoute("/redefinir-senha")({
  validateSearch: (s: Record<string, unknown>): { token?: string | undefined; email?: string | undefined } => ({
    token: typeof s["token"] === "string" ? s["token"] : undefined,
    email: typeof s["email"] === "string" ? s["email"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Nova senha — Venda Inteligente com IA" },
      { name: "description", content: "Defina uma nova senha para sua conta." },
      { property: "og:title", content: "Nova senha — Venda Inteligente com IA" },
      { property: "og:description", content: "Redefina sua senha de acesso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const { token, email } = Route.useSearch();
  const state = checkResetToken(token);
  const { resetPassword } = useAppStore();
  const navigate = useNavigate();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ pw?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof errors = {};
    if (pw.length < 6) errs.pw = "A senha deve ter ao menos 6 caracteres.";
    if (confirm !== pw) errs.confirm = "As senhas não coincidem.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    await sleep(800);
    if (email) resetPassword(email.toLowerCase(), pw);
    setLoading(false);
    toast.success("Senha redefinida! Entre com a nova senha.");
    navigate({ to: "/login" });
  }

  async function resend() {
    setResending(true);
    await sleep(900);
    setResending(false);
    setResent(true);
  }

  if (state !== "valid") {
    return (
      <AuthLayout title={state === "expired" ? "Link expirado" : "Link inválido"} subtitle="Por segurança, links de recuperação valem por 30 minutos e só podem ser usados uma vez.">
        <div className="rounded-xl border border-warning/30 bg-warning-soft p-5">
          <AlertTriangle className="mb-3 size-6 text-warning" />
          <p className="text-sm">
            {state === "expired" ? "Este link de redefinição expirou." : "Não reconhecemos este link de redefinição."} Solicite um novo link para continuar.
          </p>
        </div>
        {resent ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-start gap-3 rounded-xl border bg-success-soft/50 p-4 text-sm">
              <MailCheck className="mt-0.5 size-5 shrink-0 text-success" />
              Novo link enviado{email ? ` para ${email}` : ""}. Ele expira em 30 minutos.
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link to="/redefinir-senha" search={{ token: `ok-${Date.now().toString(36)}`, email }}>
                Simular: abrir o novo link
              </Link>
            </Button>
          </div>
        ) : email ? (
          <Button variant="glow" className="mt-5 h-11 w-full" onClick={resend} disabled={resending}>
            {resending && <Loader2 className="animate-spin" />} Solicitar novo link
          </Button>
        ) : (
          <Button asChild variant="glow" className="mt-5 h-11 w-full">
            <Link to="/esqueci-senha">Solicitar novo link</Link>
          </Button>
        )}
        <Link to="/login" className="mt-6 block text-center text-sm font-medium text-muted-foreground hover:text-foreground">
          Voltar ao login
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Criar nova senha" subtitle={email ? `Conta: ${email}` : undefined}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="pw">Nova senha</Label>
          <Input id="pw" type="password" className="mt-1.5 h-11" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!errors.pw} />
          <FieldError message={errors.pw} />
        </div>
        <div>
          <Label htmlFor="confirm">Confirmar nova senha</Label>
          <Input id="confirm" type="password" className="mt-1.5 h-11" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!errors.confirm} />
          <FieldError message={errors.confirm} />
        </div>
        <Button type="submit" variant="glow" className="h-11 w-full" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <CheckCircle2 />} Salvar nova senha
        </Button>
      </form>
    </AuthLayout>
  );
}
