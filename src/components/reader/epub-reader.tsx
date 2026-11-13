"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Book, NavItem, Rendition } from "epubjs";
import { Bookmark as BookmarkIcon, ChevronLeft, ChevronRight, List, Maximize, Settings2, Highlighter, X } from "lucide-react";
import {
  addBookmarkAction, addHighlightAction, removeBookmarkAction, removeHighlightAction, saveProgressAction,
} from "@/app/actions/reader";
import type { Dictionary } from "@/i18n/dictionaries";
import type { BookmarkDTO, HighlightDTO, ProgressDTO } from "@/types/commerce";

type Theme = "light" | "dark" | "sepia";
type Prefs = { theme: Theme; size: number; family: "serif" | "sans"; lineHeight: number; margin: number };
type Panel = "toc" | "settings" | "marks" | null;
type Color = HighlightDTO["color"];

const THEMES: Record<Theme, { bg: string; fg: string }> = {
  light: { bg: "#F2EDE3", fg: "#2A2622" },
  dark: { bg: "#171719", fg: "#E6E0D4" },
  sepia: { bg: "#F4ECD8", fg: "#5B4636" },
};
const HL: Record<Color, string> = { yellow: "#f5d76e", green: "#8fd19e", blue: "#8ab4f8", pink: "#f4a6c0" };
const DEFAULTS: Prefs = { theme: "light", size: 110, family: "serif", lineHeight: 1.7, margin: 6 };
const PREFS_KEY = "kk_reader_prefs";
const FONTS = { serif: "'Noto Serif Bengali', 'Playfair Display', Georgia, serif", sans: "'Noto Sans Bengali', Inter, system-ui, sans-serif" };

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function EpubReader({
  lang, slug, title, src, backHref, persist, sample, labels, initial,
}: {
  lang: string;
  slug: string;
  title: string;
  src: string;
  backHref: string;
  persist: boolean;
  sample: boolean;
  labels: Dictionary["reader"];
  initial: { progress: ProgressDTO | null; bookmarks: BookmarkDTO[]; highlights: HighlightDTO[] };
}) {
  const viewer = useRef<HTMLDivElement>(null);
  const rendition = useRef<Rendition | null>(null);
  const book = useRef<Book | null>(null);
  const location = useRef({ cfi: "", chapter: "", percentage: 0 });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlights = useRef<HighlightDTO[]>(initial.highlights);

  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const prefsRef = useRef<Prefs>(DEFAULTS);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [panel, setPanel] = useState<Panel>(null);
  const [toc, setToc] = useState<NavItem[]>([]);
  const [percent, setPercent] = useState(Math.round(initial.progress?.percentage ?? 0));
  const [chapter, setChapter] = useState("");
  const [bookmarks, setBookmarks] = useState(initial.bookmarks);
  const [marks, setMarks] = useState(initial.highlights);
  const [selection, setSelection] = useState<{ cfiRange: string; text: string } | null>(null);

  // ---- preferences -------------------------------------------------------

  const applyPrefs = useCallback((p: Prefs) => {
    const r = rendition.current;
    if (!r) return;
    const th = THEMES[p.theme];
    r.themes.override("color", th.fg);
    r.themes.override("background", th.bg);
    r.themes.override("font-size", `${p.size}%`);
    r.themes.override("line-height", String(p.lineHeight));
    r.themes.override("font-family", FONTS[p.family]);
    r.themes.override("padding", `0 ${p.margin}%`);
  }, []);

  const updatePrefs = (patch: Partial<Prefs>) => {
    const next = { ...prefsRef.current, ...patch };
    prefsRef.current = next;
    setPrefs(next);
    applyPrefs(next);
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };

  // ---- progress saving (debounced) ---------------------------------------
  const flush = useCallback(() => {
    if (!persist || !location.current.cfi) return;
    void saveProgressAction(slug, location.current.cfi, location.current.chapter, location.current.percentage);
  }, [persist, slug]);

  const scheduleSave = useCallback(() => {
    if (!persist) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 1500);
  }, [persist, flush]);

  // ---- open the book -------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    const el = viewer.current;
    if (!el) return;

    (async () => {
      try {
        const res = await fetch(src, { credentials: "same-origin" });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.arrayBuffer();
        const ePub = (await import("epubjs")).default;
        if (cancelled) return;

        const saved = loadPrefs();
        prefsRef.current = saved;
        setPrefs(saved);
        const b = ePub(data);
        book.current = b;
        const r = b.renderTo(el, { width: "100%", height: "100%", flow: "paginated", spread: "none", allowScriptedContent: false });
        rendition.current = r;
        applyPrefs(prefsRef.current);

        // Paint saved highlights whenever a chapter renders.
        for (const h of highlights.current) {
          r.annotations.highlight(h.cfiRange, { id: h.id }, undefined, "kk-hl", { fill: HL[h.color], "fill-opacity": "0.4", "mix-blend-mode": "multiply" });
        }

        r.on("relocated", (loc: { start: { cfi: string; href: string } }) => {
          const cfi = loc.start.cfi;
          const pct = b.locations.length() ? Math.round((b.locations.percentageFromCfi(cfi) || 0) * 100) : location.current.percentage;
          const item = flatten(b.navigation?.toc ?? []).find((n) => n.href.split("#")[0] === loc.start.href);
          location.current = { cfi, chapter: item?.label.trim() ?? location.current.chapter, percentage: pct };
          setPercent(pct);
          setChapter(location.current.chapter);
          scheduleSave();
        });

        r.on("selected", (cfiRange: string) => {
          b.getRange(cfiRange).then((range: Range | null) => {
            if (!range || cancelled) return;
            setSelection({ cfiRange, text: range.toString().slice(0, 1000) });
          });
        });
        r.on("keyup", (e: KeyboardEvent) => {
          if (e.key === "ArrowRight") void r.next();
          if (e.key === "ArrowLeft") void r.prev();
        });

        await r.display(initial.progress?.cfi || undefined);
        if (cancelled) return;
        setStatus("ready");
        b.loaded.navigation.then((nav) => !cancelled && setToc(nav.toc));

        // Page numbers/percentages need a one-off pass over the whole book.
        b.ready
          .then(() => b.locations.generate(1200))
          .then(() => {
            if (cancelled || !location.current.cfi) return;
            const pct = Math.round((b.locations.percentageFromCfi(location.current.cfi) || 0) * 100);
            location.current.percentage = pct;
            setPercent(pct);
          })
          .catch(() => undefined);
      } catch (error) {
        console.error("[reader] failed to open", error);
        if (!cancelled) setStatus("error");
      }
    })();

    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onHide);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      flush();
      rendition.current?.destroy();
      book.current?.destroy();
      rendition.current = null;
      book.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // Keyboard navigation when focus is outside the book frame.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") void rendition.current?.next();
      if (e.key === "ArrowLeft") void rendition.current?.prev();
      if (e.key === "Escape") setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ---- bookmarks & highlights ----------------------------------------------
  const addBookmark = async () => {
    const { cfi, chapter: ch, percentage } = location.current;
    if (!cfi) return;
    const label = ch || `${labels.bookmarkLabel} ${percentage}%`;
    if (!persist) {
      setBookmarks((l) => [{ id: `local-${crypto.randomUUID()}`, cfi, label, percentage, createdAt: "" }, ...l]);
      return;
    }
    const saved = await addBookmarkAction(slug, cfi, label, percentage);
    if (saved) setBookmarks((l) => [saved, ...l]);
  };
  const removeBookmark = async (id: string) => {
    setBookmarks((l) => l.filter((b) => b.id !== id));
    if (persist && !id.startsWith("local-")) await removeBookmarkAction(slug, id);
  };
  const addHighlight = async (color: Color) => {
    if (!selection) return;
    const { cfiRange, text } = selection;
    const saved = persist
      ? await addHighlightAction(slug, cfiRange, text, color)
      : { id: `local-${crypto.randomUUID()}`, cfiRange, text, color };
    if (!saved) return;
    rendition.current?.annotations.highlight(cfiRange, { id: saved.id }, undefined, "kk-hl", { fill: HL[color], "fill-opacity": "0.4", "mix-blend-mode": "multiply" });
    highlights.current = [saved, ...highlights.current];
    setMarks((l) => [saved, ...l]);
    setSelection(null);
    const contents = rendition.current?.getContents() as unknown as { window: Window }[] | undefined;
    contents?.forEach?.((c) => c.window.getSelection()?.removeAllRanges());
  };
  const removeHighlight = async (h: HighlightDTO) => {
    rendition.current?.annotations.remove(h.cfiRange, "highlight");
    highlights.current = highlights.current.filter((x) => x.id !== h.id);
    setMarks((l) => l.filter((x) => x.id !== h.id));
    if (persist && !h.id.startsWith("local-")) await removeHighlightAction(slug, h.id);
  };

  const th = THEMES[prefs.theme];
  const goTo = (target: string) => { void rendition.current?.display(target); setPanel(null); };
  const toggle = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p));
  const btn = "grid h-10 w-10 place-items-center rounded-full hover:bg-black/10";

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: th.bg, color: th.fg }} lang={lang}>
      <header className="flex items-center gap-1 border-b px-3 py-2" style={{ borderColor: `${th.fg}22` }}>
        <Link href={backHref} className={btn} aria-label={labels.close}><X size={20} /></Link>
        <div className="mx-2 min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          {chapter && <p className="truncate text-xs opacity-60">{chapter}</p>}
        </div>
        <button className={btn} onClick={() => toggle("toc")} aria-label={labels.contents} aria-pressed={panel === "toc"}><List size={20} /></button>
        <button className={btn} onClick={addBookmark} aria-label={labels.addBookmark} title={labels.addBookmark}><BookmarkIcon size={20} /></button>
        <button className={btn} onClick={() => toggle("marks")} aria-label={`${labels.bookmarks} / ${labels.highlights}`} aria-pressed={panel === "marks"}><Highlighter size={20} /></button>
        <button className={btn} onClick={() => toggle("settings")} aria-label={labels.settings} aria-pressed={panel === "settings"}><Settings2 size={20} /></button>
        <button className={`${btn} hidden sm:grid`} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} aria-label={labels.fullscreen}><Maximize size={20} /></button>
      </header>

      {sample && <p className="px-4 py-1 text-center text-xs opacity-70">{labels.sampleNotice}</p>}

      <div className="relative flex min-h-0 flex-1">
        <button className="hidden w-12 shrink-0 place-items-center opacity-50 hover:opacity-100 sm:grid" onClick={() => void rendition.current?.prev()} aria-label={labels.prev}><ChevronLeft /></button>
        <div className="relative min-w-0 flex-1">
          <div ref={viewer} className="h-full w-full" />
          {status === "loading" && <p className="absolute inset-0 grid place-items-center text-sm opacity-70">{labels.loading}</p>}
          {status === "error" && <p role="alert" className="absolute inset-0 grid place-items-center px-6 text-center text-sm">{labels.loadError}</p>}
        </div>
        <button className="hidden w-12 shrink-0 place-items-center opacity-50 hover:opacity-100 sm:grid" onClick={() => void rendition.current?.next()} aria-label={labels.next}><ChevronRight /></button>

        {panel && (
          <aside className="absolute inset-y-0 end-0 z-10 w-full max-w-sm overflow-y-auto border-s p-5 shadow-2xl" style={{ background: th.bg, borderColor: `${th.fg}22` }}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">{panel === "toc" ? labels.contents : panel === "settings" ? labels.settings : `${labels.bookmarks} / ${labels.highlights}`}</h2>
              <button className={btn} onClick={() => setPanel(null)} aria-label={labels.close}><X size={18} /></button>
            </div>

            {panel === "toc" && (
              <ul className="space-y-1 text-sm">
                {flatten(toc).map((n, i) => (
                  <li key={`${n.href}-${i}`}><button className="w-full rounded px-2 py-2 text-start hover:bg-black/10" onClick={() => goTo(n.href)}>{n.label.trim()}</button></li>
                ))}
              </ul>
            )}

            {panel === "settings" && (
              <div className="space-y-6 text-sm">
                <Range label={labels.fontSize} value={prefs.size} min={80} max={200} step={10} onChange={(v) => updatePrefs({ size: v })} suffix="%" />
                <Range label={labels.lineHeight} value={prefs.lineHeight} min={1.3} max={2.2} step={0.1} onChange={(v) => updatePrefs({ lineHeight: Math.round(v * 10) / 10 })} />
                <Range label={labels.margins} value={prefs.margin} min={0} max={15} step={1} onChange={(v) => updatePrefs({ margin: v })} suffix="%" />
                <Segment label={labels.fontFamily} value={prefs.family} options={[["serif", labels.serif], ["sans", labels.sans]]} onChange={(v) => updatePrefs({ family: v as Prefs["family"] })} />
                <Segment label={labels.theme} value={prefs.theme} options={[["light", labels.light], ["sepia", labels.sepia], ["dark", labels.dark]]} onChange={(v) => updatePrefs({ theme: v as Theme })} />
              </div>
            )}

            {panel === "marks" && (
              <div className="space-y-8 text-sm">
                <section>
                  <h3 className="mb-2 font-semibold">{labels.bookmarks}</h3>
                  {bookmarks.length === 0 ? <p className="opacity-60">{labels.noBookmarks}</p> : (
                    <ul className="space-y-1">
                      {bookmarks.map((b) => (
                        <li key={b.id} className="flex items-center gap-2">
                          <button className="min-w-0 flex-1 rounded px-2 py-2 text-start hover:bg-black/10" onClick={() => goTo(b.cfi)}>
                            <span className="line-clamp-1">{b.label}</span><span className="text-xs opacity-60">{Math.round(b.percentage)}%</span>
                          </button>
                          <button className="text-xs underline opacity-70" onClick={() => removeBookmark(b.id)}>{labels.remove}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section>
                  <h3 className="mb-2 font-semibold">{labels.highlights}</h3>
                  {marks.length === 0 ? <p className="opacity-60">{labels.noHighlights}</p> : (
                    <ul className="space-y-2">
                      {marks.map((h) => (
                        <li key={h.id} className="flex items-start gap-2">
                          <button className="min-w-0 flex-1 rounded border-s-4 px-2 py-1 text-start hover:bg-black/10" style={{ borderColor: HL[h.color] }} onClick={() => goTo(h.cfiRange)}>
                            <span className="line-clamp-3">{h.text}</span>
                          </button>
                          <button className="text-xs underline opacity-70" onClick={() => removeHighlight(h)}>{labels.remove}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </aside>
        )}

        {selection && (
          <div className="absolute inset-x-0 bottom-3 z-20 mx-auto flex w-fit items-center gap-3 rounded-full border bg-[#242426] px-4 py-2 text-[#F4EFE5] shadow-xl" role="toolbar" aria-label={labels.highlightSel}>
            <span className="text-xs opacity-80">{labels.highlightSel}</span>
            {(Object.keys(HL) as Color[]).map((c) => (
              <button key={c} onClick={() => addHighlight(c)} aria-label={labels.colors[c]} title={labels.colors[c]} className="h-6 w-6 rounded-full border border-white/30" style={{ background: HL[c] }} />
            ))}
            <button onClick={() => setSelection(null)} aria-label={labels.close}><X size={16} /></button>
          </div>
        )}
      </div>

      <footer className="flex items-center gap-3 border-t px-4 py-2 text-xs" style={{ borderColor: `${th.fg}22` }}>
        <div className="h-1 flex-1 overflow-hidden rounded-full" style={{ background: `${th.fg}22` }}>
          <div className="h-full" style={{ width: `${percent}%`, background: "#B69A6A" }} />
        </div>
        <span>{labels.progress.replace("{percent}", String(percent))}</span>
      </footer>
    </div>
  );
}

function flatten(items: NavItem[]): NavItem[] {
  return items.flatMap((i) => [i, ...flatten(i.subitems ?? [])]);
}

function Range({ label, value, min, max, step, onChange, suffix = "" }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <label className="block">
      <span className="mb-2 flex justify-between"><span>{label}</span><span className="opacity-60">{value}{suffix}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#B69A6A]" />
    </label>
  );
}

function Segment({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div>
      <p className="mb-2">{label}</p>
      <div className="flex gap-2">
        {options.map(([v, text]) => (
          <button key={v} onClick={() => onChange(v)} aria-pressed={value === v} className={`flex-1 rounded border px-3 py-2 ${value === v ? "border-[#B69A6A] bg-[#B69A6A]/20" : "border-current/20"}`}>{text}</button>
        ))}
      </div>
    </div>
  );
}
