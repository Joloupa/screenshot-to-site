import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Link2, Loader2, LockKeyhole, Plug, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Guard, PageHeader, Panel, PanelHeader, PlatformMark } from "@/components/app/common";
import { useAppStore } from "@/store/app-store";
import { PLATFORM_META } from "@/lib/mock-data";
import { sleep, timeAgo } from "@/lib/sim";
import type { SocialAccount } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/integracoes")({
  head: () => ({
    meta: [
      { title: "Integrações — Venda Inteligente com IA" },
      { name: "description", content: "Conecte Shopee, Mercado Livre, Amazon, Instagram, YouTube e TikTok." },
      { property: "og:title", content: "Integrações — Venda Inteligente com IA" },
      { property: "og:description", content: "Conecte suas contas de e-commerce e redes sociais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <Guard permission="integrations.view">
      <IntegrationsPage />
    </Guard>
  ),
});

const SCOPES: Record<string, string[]> = {
  social: ["Publicar conteúdo em seu nome", "Ler métricas de publicações", "Ver informações básicas do perfil"],
  ecommerce: ["Ler catálogo e preços de produtos", "Gerar links de afiliado", "Ler relatórios de comissão"],
};

function IntegrationsPage() {
  const { accounts, can, disconnectAccount } = useAppStore();
  const [connecting, setConnecting] = useState<SocialAccount | null>(null);
  const [disconnecting, setDisconnecting] = useState<SocialAccount | null>(null);
  const manage = can("integrations.manage");

  const group = (kind: "social" | "ecommerce") => accounts.filter((a) => PLATFORM_META[a.platform].kind === kind);

  return (
    <div>
      <PageHeader
        eyebrow="Módulo 03 · Conexões"
        title="Integrações"
        description="Conecte marketplaces para pesquisa e afiliação, e redes sociais para publicação e métricas."
      />
      <Tabs defaultValue="contas">
        <TabsList>
          <TabsTrigger value="contas">Plataformas</TabsTrigger>
          <TabsTrigger value="permissoes">Permissões por conta</TabsTrigger>
        </TabsList>
        <TabsContent value="contas" className="space-y-6 pt-4">
          {(["ecommerce", "social"] as const).map((kind) => (
            <div key={kind}>
              <h2 className="mb-3 text-sm font-semibold text-muted-foreground">{kind === "ecommerce" ? "E-commerces" : "Redes sociais"}</h2>
              <div className="grid gap-4 md:grid-cols-3">
                {group(kind).map((a) => (
                  <Panel key={a.id} className="flex flex-col p-5">
                    <div className="flex items-start justify-between">
                      <PlatformMark platform={a.platform} className="size-11 text-sm" />
                      {a.status === "connected" ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="size-3" /> Conectado
                        </Badge>
                      ) : (
                        <Badge variant="muted">Desconectado</Badge>
                      )}
                    </div>
                    <div className="mt-4 font-semibold">{PLATFORM_META[a.platform].label}</div>
                    <div className="text-sm text-muted-foreground">{a.status === "connected" ? a.accountName : "Nenhuma conta vinculada"}</div>
                    {a.connectedAt && <div className="mt-1 font-mono text-[11px] text-muted-foreground">conectado {timeAgo(a.connectedAt)}</div>}
                    <div className="mt-auto pt-5">
                      {a.status === "connected" ? (
                        <Button variant="outline" className="w-full" disabled={!manage} onClick={() => setDisconnecting(a)}>
                          <Unplug /> Desconectar
                        </Button>
                      ) : (
                        <Button variant="glow" className="w-full" disabled={!manage} onClick={() => setConnecting(a)}>
                          <Plug /> Conectar Conta
                        </Button>
                      )}
                    </div>
                  </Panel>
                ))}
              </div>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="permissoes" className="pt-4">
          <PermissionsMatrix readOnly={!manage} />
        </TabsContent>
      </Tabs>

      <OAuthDialog account={connecting} onClose={() => setConnecting(null)} />

      <AlertDialog open={!!disconnecting} onOpenChange={(o) => !o && setDisconnecting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desconectar {disconnecting && PLATFORM_META[disconnecting.platform].label}?</AlertDialogTitle>
            <AlertDialogDescription>Agendamentos e coleta de métricas desta conta serão pausados até uma nova conexão.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (disconnecting) disconnectAccount(disconnecting.id);
                toast("Conta desconectada");
              }}
            >
              Desconectar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function OAuthDialog({ account, onClose }: { account: SocialAccount | null; onClose: () => void }) {
  const { connectAccount } = useAppStore();
  const [step, setStep] = useState<"login" | "consent" | "redirect">("login");
  const [name, setName] = useState("");
  const meta = account ? PLATFORM_META[account.platform] : null;

  function close() {
    setStep("login");
    setName("");
    onClose();
  }

  async function authorize() {
    if (!account) return;
    setStep("redirect");
    await sleep(1500);
    connectAccount(account.id, name.trim() || (meta?.kind === "social" ? "@minhaconta" : "Conta de afiliado"));
    toast.success(`${meta?.label} conectado com sucesso`);
    close();
  }

  return (
    <Dialog open={!!account} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-md">
        {account && meta && (
          <>
            <DialogHeader>
              <div className="mb-2 flex items-center gap-3">
                <PlatformMark platform={account.platform} />
                <Link2 className="size-4 text-muted-foreground" />
                <div className="flex size-9 items-center justify-center rounded-lg bg-gradient-primary font-display text-xs font-bold text-primary-foreground">IA</div>
              </div>
              <DialogTitle>{step === "consent" ? `Autorizar acesso ao ${meta.label}` : `Entrar com ${meta.label}`}</DialogTitle>
              <DialogDescription className="flex items-center gap-1.5 font-mono text-[11px]">
                <LockKeyhole className="size-3" /> oauth.{account.platform}.com · conexão segura (simulada)
              </DialogDescription>
            </DialogHeader>
            {step === "login" && (
              <div className="space-y-3">
                <div>
                  <Label>{meta.kind === "social" ? "Usuário da conta" : "Nome da conta de afiliado"}</Label>
                  <Input className="mt-1.5" value={name} onChange={(e) => setName(e.target.value)} placeholder={meta.kind === "social" ? "@sualoja" : "Afiliado #12345"} />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={close}>
                    Cancelar
                  </Button>
                  <Button variant="glow" onClick={() => setStep("consent")}>
                    Continuar
                  </Button>
                </DialogFooter>
              </div>
            )}
            {step === "consent" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Venda Inteligente com IA está solicitando permissão para:</p>
                <ul className="space-y-2">
                  {(SCOPES[meta.kind] ?? []).map((s) => (
                    <li key={s} className="flex items-center gap-2 text-sm">
                      <CheckCircle2 className="size-4 text-success" /> {s}
                    </li>
                  ))}
                </ul>
                <DialogFooter>
                  <Button variant="outline" onClick={close}>
                    Negar
                  </Button>
                  <Button variant="glow" onClick={authorize}>
                    Autorizar
                  </Button>
                </DialogFooter>
              </div>
            )}
            {step === "redirect" && (
              <div className="flex flex-col items-center gap-3 py-6 text-sm text-muted-foreground">
                <Loader2 className="size-6 animate-spin text-primary" />
                Trocando código de autorização por token…
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PermissionsMatrix({ readOnly }: { readOnly: boolean }) {
  const { accounts, users, agents, toggleAccountAccess } = useAppStore();
  const activeUsers = users.filter((u) => u.active);
  return (
    <Panel className="overflow-hidden">
      <PanelHeader title="Quem pode gerenciar cada conta" description="Marque quais usuários e agentes podem publicar ou operar em cada canal." />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-surface text-left text-xs text-muted-foreground">
              <th className="sticky left-0 bg-surface px-4 py-3 font-medium">Conta</th>
              {activeUsers.map((u) => (
                <th key={u.id} className="px-3 py-3 text-center font-medium">
                  {u.name.split(" ")[0]}
                </th>
              ))}
              {agents.map((a) => (
                <th key={a.id} className="px-3 py-3 text-center font-medium text-primary">
                  {a.name.replace("Agente ", "")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {accounts.map((acc) => (
              <tr key={acc.id} className="border-b last:border-0">
                <td className="sticky left-0 bg-card px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <PlatformMark platform={acc.platform} className="size-7 text-[10px]" />
                    <div>
                      <div className="font-medium">{PLATFORM_META[acc.platform].label}</div>
                      <div className="text-[11px] text-muted-foreground">{acc.status === "connected" ? acc.accountName : "desconectada"}</div>
                    </div>
                  </div>
                </td>
                {activeUsers.map((u) => (
                  <td key={u.id} className="px-3 py-3 text-center">
                    <Checkbox
                      disabled={readOnly}
                      checked={acc.allowedUserIds.includes(u.id)}
                      onCheckedChange={() => toggleAccountAccess(acc.id, "user", u.id)}
                      aria-label={`${u.name} em ${acc.accountName}`}
                    />
                  </td>
                ))}
                {agents.map((a) => (
                  <td key={a.id} className="px-3 py-3 text-center">
                    <Checkbox
                      disabled={readOnly}
                      checked={acc.allowedAgentIds.includes(a.id)}
                      onCheckedChange={() => toggleAccountAccess(acc.id, "agent", a.id)}
                      aria-label={`${a.name} em ${acc.accountName}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
