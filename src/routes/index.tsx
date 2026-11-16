import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Venda Inteligente com IA — Painel" },
      { name: "description", content: "Plataforma de automação de marketing e vendas orientada por agentes de IA." },
      { property: "og:title", content: "Venda Inteligente com IA" },
      { property: "og:description", content: "Pesquise produtos, gere campanhas, aprove e publique com agentes de IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});
