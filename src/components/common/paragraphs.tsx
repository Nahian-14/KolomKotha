import { cn } from "@/lib/utils/cn";

/**
 * Renders plain text as paragraphs (blank line = new paragraph).
 * Always rendered as text, never as HTML, so it cannot inject markup.
 */
export function Paragraphs({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={cn("space-y-4", className)}>
      {parts.map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}
