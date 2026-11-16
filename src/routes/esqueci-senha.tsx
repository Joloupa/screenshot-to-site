import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { AuthLayout, FieldError } from "@/components/app/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sleep } from "@/lib/sim";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => ({
    meta: [
      { title: "Recuperar senha — Venda Inteligente com IA" },
      { name: "description", content: "Receba instruções para redefinir a senha da sua conta." },
      { property: "og:title", content: "Recuperar senha — Venda Inteligente com IA" },
      { property: "og:description", content: "Recupere o acesso à sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ForgotPage,
});

function ForgotPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError("Informe um e-mail válido.");
      return;
    }
    setError(undefined);
    setLoading(true);
    await sleep(900);
    setLoading(false);
    setSent(true);
  }

  const token = `ok-${Math.random().toString(36).slice(2, 10)}`;

  return (
    <AuthLayout title="Esqueci minha senha" subtitle="Enviaremos um link para você criar uma nova senha.">
      {sent ? (
        <div className="space-y-5">
          <div className="rounded-xl border bg-success-soft/50 p-5">
            <MailCheck className="mb-3 size-6 text-success" />
            <div className="font-semibold">Verifique sua caixa de entrada</div>
            <p className="mt-1 text-sm text-muted-foreground">
              Se houver uma conta associada a <strong className="text-foreground">{email}</strong>, você receberá as instruções de recuperação em alguns minutos.
            </p>
          </div>
          <div className="rounded-xl border border-dashed p-4">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Simular e-mail recebido</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild variant="outline" className="flex-1">
                <Link to="/redefinir-senha" search={{ token, email }}>
                  Abrir link válido
                </Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link to="/redefinir-senha" search={{ token: "expirado", email }}>
                  Abrir link expirado
                </Link>
              </Button>
            </div>
          </div>
          <Button variant="ghost" onClick={() => setSent(false)} className="w-full">
            Reenviar para outro e-mail
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="email">E-mail da conta</Label>
            <Input
              id="email"
              type="email"
              className="mt-1.5 h-11"
              value={email}
              aria-invalid={!!error}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@empresa.com"
            />
            <FieldError message={error} />
          </div>
          <Button type="submit" variant="glow" className="h-11 w-full" disabled={loading}>
            {loading && <Loader2 className="animate-spin" />} Enviar instruções
          </Button>
        </form>
      )}
      <Link to="/login" className="mt-6 flex items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Voltar ao login
      </Link>
    </AuthLayout>
  );
}
