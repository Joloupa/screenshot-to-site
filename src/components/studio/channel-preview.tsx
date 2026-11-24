import { Bookmark, Heart, MessageCircle, Music2, Plus, Send, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { plainText, CHANNEL_LABELS } from "@/lib/compliance";
import type { Channel, MediaItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  channel: Channel;
  caption: string;
  hashtags: string[];
  media: MediaItem[];
  account: string;
}

function Media({ media, className }: { media: MediaItem | undefined; className?: string }) {
  if (!media) return <div className={cn("flex items-center justify-center bg-gradient-primary text-xs text-primary-foreground", className)}>Sem mídia</div>;
  return media.kind === "video" ? (
    <video src={media.url} className={cn("object-cover", className)} muted autoPlay loop playsInline />
  ) : (
    <img src={media.url} alt={media.name} className={cn("object-cover", className)} />
  );
}

function Avatar({ name }: { name: string }) {
  return <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-instagram-gradient p-[2px]"><div className="flex size-full items-center justify-center rounded-full bg-phone font-display text-[9px] font-bold text-overlay-foreground">{name.replace("@", "").slice(0, 2).toUpperCase()}</div></div>;
}

/** Pré-visualização realista do post em cada canal. */
export function ChannelPreview({ channel, caption, hashtags, media, account }: Props) {
  const text = plainText(caption);
  const tags = hashtags.join(" ");
  const first = media[0];

  return (
    <div className="mx-auto w-full max-w-[300px]">
      <div className="relative overflow-hidden rounded-[2.4rem] border-[6px] border-phone bg-phone shadow-card" style={{ aspectRatio: "9 / 18.5" }}>
        <div className="absolute left-1/2 top-2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-phone" />
        {channel === "instagram_feed" ? (
          <div className="flex h-full flex-col bg-background pt-8 text-foreground">
            <div className="flex items-center justify-between px-3 py-2">
              <div className="font-display text-sm font-bold italic">Instagram</div>
              <div className="flex gap-3">
                <Heart className="size-4" />
                <Send className="size-4" />
              </div>
            </div>
            <div className="flex items-center gap-2 px-3 py-2">
              <Avatar name={account} />
              <div className="text-[11px] font-semibold">{account}</div>
              <div className="ml-auto text-[11px] text-muted-foreground">Patrocinado</div>
            </div>
            <Media media={first} className="aspect-square w-full" />
            <div className="flex items-center gap-3 px-3 py-2">
              <Heart className="size-4" />
              <MessageCircle className="size-4" />
              <Send className="size-4" />
              <Bookmark className="ml-auto size-4" />
            </div>
            <div className="px-3 text-[11px] font-semibold">1.284 curtidas</div>
            <div className="line-clamp-4 px-3 pt-1 text-[11px] leading-snug">
              <span className="font-semibold">{account} </span>
              {text} <span className="text-info">{tags}</span>
            </div>
          </div>
        ) : (
          <div className="relative h-full text-overlay-foreground">
            <Media media={first} className="absolute inset-0 size-full" />
            <div className="absolute inset-0 bg-gradient-to-b from-overlay via-transparent to-overlay" />
            <div className="absolute inset-x-0 top-8 z-10 flex items-center justify-center gap-4 text-[12px] font-semibold">
              {channel === "tiktok" ? (
                <>
                  <span className="opacity-70">Seguindo</span>
                  <span className="border-b-2 border-overlay-foreground pb-0.5">Para você</span>
                </>
              ) : channel === "youtube_shorts" ? (
                <span className="flex items-center gap-1">
                  <span className="rounded bg-brand-youtube px-1 text-[10px]">▶</span> Shorts
                </span>
              ) : (
                <span className="font-display">Reels</span>
              )}
            </div>
            <div className="absolute bottom-24 right-2.5 z-10 flex flex-col items-center gap-4 text-[10px]">
              {channel === "youtube_shorts" ? (
                <>
                  <Action icon={<ThumbsUp className="size-5" />} label="2,4 mil" />
                  <Action icon={<ThumbsDown className="size-5" />} label="Não" />
                  <Action icon={<MessageCircle className="size-5" />} label="128" />
                  <Action icon={<Share2 className="size-5" />} label="Compart." />
                </>
              ) : (
                <>
                  {channel === "tiktok" && (
                    <div className="relative mb-1">
                      <Avatar name={account} />
                      <Plus className="absolute -bottom-1.5 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-brand-youtube p-0.5" />
                    </div>
                  )}
                  <Action icon={<Heart className="size-5" />} label="8,1 mil" />
                  <Action icon={<MessageCircle className="size-5" />} label="342" />
                  <Action icon={channel === "tiktok" ? <Bookmark className="size-5" /> : <Send className="size-5" />} label="1,2 mil" />
                </>
              )}
            </div>
            <div className="absolute inset-x-0 bottom-0 z-10 space-y-1.5 p-3 pr-14">
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                {channel !== "tiktok" && <Avatar name={account} />}
                {account}
                {channel === "youtube_shorts" ? (
                  <span className="rounded-full bg-overlay-foreground px-2 py-0.5 text-[9px] text-phone">Inscrever-se</span>
                ) : channel === "instagram_reels" ? (
                  <span className="rounded-md border border-overlay-foreground/60 px-1.5 py-0.5 text-[9px]">Seguir</span>
                ) : null}
              </div>
              <div className="line-clamp-3 text-[11px] leading-snug">
                {text} <span className="font-semibold">{tags}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] opacity-85">
                <Music2 className="size-3" /> Áudio original · {account}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{CHANNEL_LABELS[channel]}</div>
    </div>
  );
}

function Action({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 drop-shadow">
      {icon}
      <span>{label}</span>
    </div>
  );
}
