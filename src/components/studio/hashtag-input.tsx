import { useState } from "react";
import { X } from "lucide-react";
import { FORBIDDEN_HASHTAGS } from "@/lib/compliance";
import { cn } from "@/lib/utils";

export function HashtagInput({ value, onChange, readOnly }: { value: string[]; onChange: (v: string[]) => void; readOnly?: boolean | undefined }) {
  const [text, setText] = useState("");
  function add(raw: string) {
    const tags = raw
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`).toLowerCase());
    if (tags.length) onChange(Array.from(new Set([...value, ...tags])));
    setText("");
  }
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border bg-background px-2 py-1.5">
      {value.map((t) => {
        const bad = FORBIDDEN_HASHTAGS.includes(t.toLowerCase());
        return (
          <span key={t} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", bad ? "bg-destructive-soft text-destructive" : "bg-info-soft text-info")}>
            {t}
            {!readOnly && (
              <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remover ${t}`}>
                <X className="size-3" />
              </button>
            )}
          </span>
        );
      })}
      {!readOnly && (
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "," || e.key === " ") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => text && add(text)}
          placeholder={value.length ? "" : "#hashtag e Enter"}
          aria-label="Adicionar hashtag"
          className="min-w-[120px] flex-1 bg-transparent px-1 text-sm outline-none"
        />
      )}
    </div>
  );
}
