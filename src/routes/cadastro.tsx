import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout, FieldError } from "@/components/app/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAppStore } from "@/store/app-store";
import { sleep } from "@/lib/sim";
import { cn } from "@/lib/utils";
import type { SignupErrors, SignupInput } from "@/lib/auth-rules";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Criar conta — Venda Inteligente com IA" },
      { name: "description", content: "Crie sua conta e comece a automatizar suas vendas com agentes de IA." },
      { property: "og:title", content: "Criar conta — Venda Inteligente com IA" },
      { property: "og:description", content: "Cadastre-se na plataforma de vendas com agentes de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SignupPage,
});

const FIELDS: { key: keyof SignupInput; label: string; type: string; placeholder: string; auto: string }[] = [
  { key: "name", label: "Nome completo", type: "text", placeholder: "Maria Silva", auto: "name" },
  { key: "email", label: "E-mail", type: "email", placeholder: "voce@empresa.com", auto: "email" },
  { key: "password", label: "Senha", type: "password", placeholder: "Mínimo 6 caracteres", auto: "new-password" },
  { key: "confirm", label: "Confirmação de senha", type: "password", placeholder: "Repita a senha", auto: "new-password" },
];

function SignupPage() {
  const { signup } = useAppStore();
  const navigate = useNavigate();
  const [form, setForm] = useState<SignupInput>({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<SignupErrors>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await sleep(800);
    const r = signup(form);
    setLoading(false);
    setErrors(r.errors);
    if (!r.ok) {
      toast.error("Revise os campos destacados");
      return;
    }
    toast.success("Conta criada com sucesso!");
    setDone(true);
  }

  return (
    <AuthLayout title="Criar sua conta" subtitle="Leva menos de um minuto. Novos usuários entram como Operador.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {FIELDS.map((f) => (
          <div key={f.key}>
            <Label htmlFor={f.key} className={cn(errors[f.key] && "text-destructive")}>
              {f.label} <span className="text-destructive">*</span>
            </Label>
            <Input
              id={f.key}
              type={f.type}
              autoComplete={f.auto}
              placeholder={f.placeholder}
              value={form[f.key]}
              aria-invalid={!!errors[f.key]}
              aria-describedby={errors[f.key] ? `${f.key}-err` : undefined}
              onChange={(e) => {
                setForm((s) => ({ ...s, [f.key]: e.target.value }));
                if (errors[f.key]) setErrors((s) => ({ ...s, [f.key]: undefined }));
              }}
              className={cn("mt-1.5 h-11", errors[f.key] && "border-destructive bg-destructive-soft/40 focus-visible:ring-destructive")}
            />
            <FieldError id={`${f.key}-err`} message={errors[f.key]} />
          </div>
        ))}
        <Button type="submit" variant="glow" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />} Criar conta
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Dica: use <code className="font-mono text-foreground">existente@teste.com</code> para ver o erro de e-mail duplicado.
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Entrar
        </Link>
      </p>

      <Dialog open={done} onOpenChange={setDone}>
        <DialogContent>
          <DialogHeader className="items-center text-center sm:text-center">
            <div className="mb-2 flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle2 className="size-7" />
            </div>
            <DialogTitle>Conta criada com sucesso!</DialogTitle>
            <DialogDescription>
              Bem-vindo(a), {form.name.split(" ")[0]}. Entre com <strong>{form.email}</strong> e a senha que você acabou de criar.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="glow" className="w-full" onClick={() => navigate({ to: "/login" })}>
              Ir para o login
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AuthLayout>
  );
}
