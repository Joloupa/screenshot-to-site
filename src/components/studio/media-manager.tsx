import { useRef, useState } from "react";
import { Film, ImagePlus, Library, Loader2, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { AI_MEDIA_LIBRARY, PRODUCT_IMAGES } from "@/lib/mock-data";
import { sleep, uid } from "@/lib/sim";
import type { MediaItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_PERSIST = 1.5 * 1024 * 1024;

export function MediaManager({ value, onChange, readOnly, onAgent }: { value: MediaItem[]; onChange: (m: MediaItem[]) => void; readOnly?: boolean | undefined; onAgent?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useState(false);
  const [generating, setGenerating] = useState(false);

  async function upload(files: FileList | null) {
    if (!files) return;
    const items: MediaItem[] = [];
    for (const f of Array.from(files)) {
      const kind = f.type.startsWith("video") ? "video" : "image";
      const url =
        f.size <= MAX_PERSIST && kind === "image"
          ? await new Promise<string>((res) => {
              const r = new FileReader();
              r.onload = () => res(String(r.result));
              r.readAsDataURL(f);
            })
          : URL.createObjectURL(f);
      items.push({ id: uid("md"), url, kind, name: f.name, origin: "upload" });
    }
    onChange([...value, ...items]);
    toast.success(`${items.length} arquivo(s) anexado(s)`);
  }

  async function generate() {
    setGenerating(true);
    onAgent?.();
    await sleep(2200);
    const url = PRODUCT_IMAGES[Math.floor(Math.random() * PRODUCT_IMAGES.length)];
    if (!url) { setGenerating(false); return; }
    onChange([...value, { id: uid("md"), url, kind: "image", name: `ia-cena-${value.length + 1}.jpg`, origin: "ai" }]);
    setGenerating(false);
    toast.success("Agente de Vídeo gerou uma nova cena");
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((m) => (
          <div key={m.id} className="group relative aspect-square overflow-hidden rounded-lg border bg-muted">
            {m.kind === "video" ? (
              <video src={m.url} className="size-full object-cover" muted />
            ) : (
              <img src={m.url} alt={m.name} className="size-full object-cover" loading="lazy" />
            )}
            <Badge variant={m.origin === "ai" ? "primary" : "muted"} className="absolute left-1 top-1 px-1.5 py-0 text-[9px]">
              {m.origin === "ai" ? "IA" : m.kind === "video" ? "Vídeo" : "Upload"}
            </Badge>
            {!readOnly && (
              <button
                type="button"
                onClick={() => onChange(value.filter((x) => x.id !== m.id))}
                className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-md bg-overlay text-overlay-foreground opacity-0 transition-opacity group-hover:opacity-100"
                aria-label={`Remover ${m.name}`}
              >
                <Trash2 className="size-3" />
              </button>
            )}
          </div>
        ))}
        {generating && (
          <div className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border skeleton-shimmer text-[10px] text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" /> Gerando…
          </div>
        )}
        {!value.length && !generating && (
          <div className="col-span-full flex items-center gap-2 rounded-lg border border-dashed p-4 text-xs text-muted-foreground">
            <ImagePlus className="size-4" /> Nenhuma mídia anexada ainda.
          </div>
        )}
      </div>
      {!readOnly && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()}>
            <Upload /> Enviar arquivo
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setLibrary(true)}>
            <Library /> Biblioteca da IA
          </Button>
          <Button type="button" size="sm" variant="soft" onClick={generate} disabled={generating}>
            {generating ? <Loader2 className="animate-spin" /> : <Sparkles />} Gerar com Agente de Vídeo
          </Button>
        </div>
      )}

      <Dialog open={library} onOpenChange={setLibrary}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Film className="size-4 text-primary" /> Mídias geradas pelos agentes
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {AI_MEDIA_LIBRARY.map((m) => {
              const added = value.some((v) => v.url === m.url);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (!added) onChange([...value, { ...m, id: uid("md") }]);
                    setLibrary(false);
                  }}
                  className={cn("overflow-hidden rounded-lg border text-left transition-colors hover:border-primary", added && "border-primary")}
                >
                  <img src={m.url} alt={m.name} className="aspect-square w-full object-cover" loading="lazy" />
                  <div className="truncate p-2 text-[11px]">{m.name}</div>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
