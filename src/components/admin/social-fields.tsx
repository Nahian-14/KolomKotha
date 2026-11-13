import { Label, adminInput } from "./admin-form";

const NAMES = ["facebook", "instagram", "youtube", "twitter", "linkedin", "website"] as const;

export function SocialFields({ value }: { value: Partial<Record<(typeof NAMES)[number], string>> }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {NAMES.map((n) => (
        <Label key={n} label={n[0].toUpperCase() + n.slice(1)}><input name={`social_${n}`} defaultValue={value[n] ?? ""} placeholder="https://…" className={adminInput} /></Label>
      ))}
    </div>
  );
}
