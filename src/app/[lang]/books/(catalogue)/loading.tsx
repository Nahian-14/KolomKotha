import { Container } from "@/components/ui/container";

export default function Loading() {
  return (
    <Container className="py-16" aria-busy="true">
      <div className="mb-10 h-8 w-48 animate-pulse rounded bg-surface" />
      <div className="mb-10 h-28 animate-pulse rounded-[var(--radius)] bg-surface" />
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] animate-pulse rounded-[var(--radius)] bg-surface" />
        ))}
      </div>
    </Container>
  );
}
