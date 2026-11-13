"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

// Error boundaries are client components and can't read the server dictionary,
// so the few strings needed here are inlined for both languages.
const text = {
  bn: { title: "কিছু একটা ভুল হয়েছে", body: "পাতাটি লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।", retry: "আবার চেষ্টা করুন" },
  en: { title: "Something went wrong", body: "The page couldn't be loaded. Please try again in a moment.", retry: "Try again" },
};

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = usePathname().startsWith("/en") ? "en" : "bn";
  const s = text[lang];
  return (
    <Container className="max-w-xl py-28 text-center">
      <h1 className="text-2xl">{s.title}</h1>
      <p className="mt-3 text-muted">{s.body}</p>
      <Button onClick={reset} className="mt-8">{s.retry}</Button>
    </Container>
  );
}
