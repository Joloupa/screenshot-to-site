import { describe, expect, it } from "vitest";
import { generateResults } from "@/lib/mock-data";
import { getPlatformMeta, repairProductSource } from "@/lib/platform-rules";
import type { ProductResult } from "@/lib/types";

function savedProduct(source: unknown, url: string): ProductResult {
  return JSON.parse(JSON.stringify({ ...generateResults("fone bluetooth")[0], source, url }));
}

describe("Saved research platform recovery", () => {
  it.each([
    ["https://shopee.com.br/fone", "shopee"],
    ["https://www.mercadolivre.com.br/fone", "mercadolivre"],
    ["https://www.amazon.com.br/fone", "amazon"],
  ])("recovers missing sources from %s", (url, source) => {
    const product = savedProduct(null, url);
    expect(repairProductSource(product)).toEqual({ ...product, source });
  });

  it("preserves recognized sources", () => {
    const product = savedProduct("amazon", "https://shopee.com.br/fone");
    expect(repairProductSource(product)).toBe(product);
  });

  it.each([null, undefined, "legacy-marketplace", "toString", "__proto__"])("handles unrecognized metadata %s", (source) => {
    expect(getPlatformMeta(source)).toMatchObject({ short: "?", kind: "ecommerce" });
  });

  it("does not recover a marketplace from a lookalike host", () => {
    const product = savedProduct(null, "https://amazon.com.br.example.com/fone");
    expect(repairProductSource(product).source).toBeNull();
  });

  it("generates recognized sources for every result", () => {
    for (const query of ["fone bluetooth com cancelamento de ruído", "smartwatch", "garrafa térmica"]) {
      for (const product of generateResults(query)) {
        expect(["shopee", "mercadolivre", "amazon"]).toContain(product.source);
        expect(getPlatformMeta(product.source).short).not.toBe("?");
      }
    }
  });
});