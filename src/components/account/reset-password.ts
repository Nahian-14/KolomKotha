"use client";

import { sendReset } from "@/lib/firebase/auth-client";

export const resetPasswordFor = (email: string, lang: string) => sendReset(email, lang);
