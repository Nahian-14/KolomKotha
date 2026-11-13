import "server-only";
import { connectToDatabase } from "@/lib/db/mongoose";
import { dataMode } from "@/lib/db/mode";
import { Author } from "@/models/author";
import { SiteSettings } from "@/models/site-settings";
import type { AuthorDTO, SiteSettingsDTO } from "@/types/content";
import { toAuthorDTO, toSettingsDTO } from "./mappers";
import { sampleAuthorDTO, sampleSettingsDTO } from "./sample";

/** The single author profile, or null if the admin hasn't created it yet. */
export async function getAuthor(): Promise<AuthorDTO | null> {
  const mode = dataMode();
  if (mode === "none") return null;
  if (mode === "sample") return sampleAuthorDTO();
  await connectToDatabase();
  const doc = await Author.findOne().lean();
  return doc ? toAuthorDTO(doc) : null;
}

export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  const mode = dataMode();
  if (mode === "none") return toSettingsDTO(null);
  if (mode === "sample") return sampleSettingsDTO();
  await connectToDatabase();
  return toSettingsDTO(await SiteSettings.findOne({ key: "main" }).lean());
}
