"use server";

import { revalidatePath } from "next/cache";
import { connectToDatabase } from "@/lib/db/mongoose";
import { fieldErrors } from "@/lib/validation/forms";
import { profileSchema } from "@/lib/validation/commerce";
import { dbReady } from "@/services/commerce";
import { User } from "@/models/user";
import type { FormState } from "@/types/forms";
import { parseLang, userOrLogin } from "./shared";

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const lang = parseLang(formData.get("lang"));
  const user = await userOrLogin(lang, `/${lang}/account/settings`);

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") ?? "",
    locale: formData.get("locale"),
  });
  if (!parsed.success) return { status: "error", error: "invalid", fields: fieldErrors(parsed.error) };
  if (!dbReady()) return { status: "error", error: "unavailable" };

  try {
    await connectToDatabase();
    await User.updateOne(
      { _id: user.id },
      {
        $set: {
          name: parsed.data.name,
          phone: parsed.data.phone,
          locale: parsed.data.locale,
          "notifications.newBooks": formData.get("newBooks") === "on",
          "notifications.orderUpdates": formData.get("orderUpdates") === "on",
        },
      },
    );
  } catch (error) {
    console.error("[account] update failed", error);
    return { status: "error", error: "serverError" };
  }
  revalidatePath(`/${lang}/account`, "layout");
  return { status: "success" };
}
