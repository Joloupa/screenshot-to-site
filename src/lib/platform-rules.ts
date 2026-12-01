import { PLATFORM_META } from "@/lib/mock-data";
import type { PlatformType, ProductResult } from "@/lib/types";

function isPlatform(value: unknown): value is PlatformType {
  return typeof value === "string" && Object.hasOwn(PLATFORM_META, value);
}

export function getPlatformMeta(value: unknown) {
  return isPlatform(value)
    ? PLATFORM_META[value]
    : { label: "Fonte indisponível", kind: "ecommerce" as const, color: "bg-muted", short: "?" };
}

// Older saved results can lack a source. Recover it without discarding research.
export function repairProductSource(product: ProductResult): ProductResult {
  if (isPlatform(product.source)) return product;
  try {
    const hostname = new URL(product.url).hostname;
    const domains = [
      ["shopee.com.br", "shopee"],
      ["mercadolivre.com.br", "mercadolivre"],
      ["amazon.com.br", "amazon"],
    ] as const;
    for (const [domain, source] of domains) {
      if (hostname === domain || hostname.endsWith(`.${domain}`)) return { ...product, source };
    }
  } catch {
    // Unknown sources stay unknown; never invent a marketplace.
  }
  return product;
}