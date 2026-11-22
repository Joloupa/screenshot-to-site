import { useEffect, useRef, useState } from "react";
import { Bold, Code2, Heading2, Italic, List, ListOrdered, Type } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { htmlToMd, mdToHtml } from "@/lib/markdown";
import { cn } from "@/lib/utils";

type Mode = "visual" | "markdown";

/** Editor WYSIWYG + Markdown. O valor é sempre Markdown. */
export function RichEditor({
  value,
  onChange,
  readOnly,
  minHeight = 180,
  limit,
  label,
}: {
  value: string;
  onChange: (md: string) => void;
  readOnly?: boolean | undefined;
  minHeight?: number;
  limit?: number | undefined;
  label: string;
}) {
  const [mode, setMode] = useState<Mode>("visual");
  const ref = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);

  useEffect(() => {
    if (mode !== "visual" || !ref.current) return;
    if (value !== lastEmitted.current) {
      ref.current.innerHTML = mdToHtml(value);
      lastEmitted.current = value;
    }
  }, [value, mode]);

  function emit() {
    if (!ref.current) return;
    const md = htmlToMd(ref.current.innerHTML);
    lastEmitted.current = md;
    onChange(md);
  }

  function cmd(c: string, arg?: string) {
    ref.current?.focus();
    document.execCommand(c, false, arg);
    emit();
  }

  const chars = value.replace(/[#*_`>-]/g, "").length;

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-background focus-within:border-primary/60", readOnly && "opacity-80")}>
      <div className="flex items-center gap-1 border-b bg-surface px-2 py-1.5">
        {mode === "visual" && !readOnly && (
          <>
            <ToolBtn label="Negrito" onClick={() => cmd("bold")}>
              <Bold />
            </ToolBtn>
            <ToolBtn label="Itálico" onClick={() => cmd("italic")}>
              <Italic />
            </ToolBtn>
            <ToolBtn label="Título" onClick={() => cmd("formatBlock", "h2")}>
              <Heading2 />
            </ToolBtn>
            <ToolBtn label="Lista" onClick={() => cmd("insertUnorderedList")}>
              <List />
            </ToolBtn>
            <ToolBtn label="Lista numerada" onClick={() => cmd("insertOrderedList")}>
              <ListOrdered />
            </ToolBtn>
          </>
        )}
        <div className="ml-auto flex rounded-md border bg-background p-0.5 text-[11px]">
          {(
            [
              ["visual", "Visual", Type],
              ["markdown", "Markdown", Code2],
            ] as const
          ).map(([m, l, Icon]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                lastEmitted.current = null;
                setMode(m);
              }}
              className={cn("flex items-center gap-1 rounded px-2 py-1 font-medium", mode === m ? "bg-primary-soft text-foreground" : "text-muted-foreground")}
            >
              <Icon className="size-3" />
              {l}
            </button>
          ))}
        </div>
      </div>
      {mode === "visual" ? (
        <div
          ref={ref}
          role="textbox"
          aria-label={label}
          aria-multiline
          contentEditable={!readOnly}
          suppressContentEditableWarning
          onInput={emit}
          className="rich-content px-4 py-3 text-sm outline-none"
          style={{ minHeight }}
        />
      ) : (
        <Textarea
          aria-label={`${label} (Markdown)`}
          readOnly={readOnly}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-none border-0 font-mono text-xs shadow-none focus-visible:ring-0"
          style={{ minHeight }}
        />
      )}
      {limit && (
        <div className={cn("border-t px-3 py-1.5 text-right font-mono text-[10px]", chars > limit ? "text-destructive" : "text-muted-foreground")}>
          {chars}/{limit}
        </div>
      )}
    </div>
  );
}

function ToolBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-3.5"
    >
      {children}
    </button>
  );
}
