"use client";

import { useCallback, useState } from "react";
import type { FormState } from "@/types/forms";

type FormAction = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * Wraps a server action so every submission carries `ts`, the moment this form
 * first appeared in the browser. The server uses it to reject bots that submit
 * instantly. It is added at submit time, so neither React's form reset nor the
 * page refresh that follows a server action can change it.
 */
export function useStampedAction(action: FormAction): FormAction {
  const [shownAt] = useState(() => Date.now());
  return useCallback(
    (prev, formData) => {
      formData.set("ts", String(shownAt));
      return action(prev, formData);
    },
    [action, shownAt],
  );
}
