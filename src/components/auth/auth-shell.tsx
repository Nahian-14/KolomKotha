import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-md py-14 sm:py-20">
      <h1 className="text-3xl">{title}</h1>
      <OrnamentDivider className="my-4" />
      <p className="mb-8 text-sm text-muted">{subtitle}</p>
      <div className="rounded-[var(--radius)] border border-line bg-surface p-6 sm:p-8">{children}</div>
    </Container>
  );
}
