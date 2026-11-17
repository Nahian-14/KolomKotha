import { getAuthor } from "@/services/author";
import { adminAuthorPortrait, adminOtherWorks } from "@/services/admin";
import { PageHeader } from "@/components/admin/ui";
import { AdminForm, BiInput, Label, adminInput } from "@/components/admin/admin-form";
import { EntryListEditor } from "@/components/admin/entry-list-editor";
import { FileUpload } from "@/components/admin/file-upload";
import { SocialFields } from "@/components/admin/social-fields";
import { saveAuthorAction } from "@/app/admin/actions/content";

export const metadata = { title: "Author profile" };
const E = { bn: "", en: "" };
// Only "other works" use cover pictures; the other lists are edited without one.
const plain = (list: { year: string; title: { bn: string; en: string }; description: { bn: string; en: string }; url: string }[] | undefined) =>
  (list ?? []).map((e) => ({ year: e.year, title: e.title, description: e.description, url: e.url, cover: "" }));

export default async function AuthorAdmin() {
  const [a, portrait, otherWorks] = await Promise.all([getAuthor(), adminAuthorPortrait(), adminOtherWorks()]);
  return (
    <>
      <PageHeader title="Author profile" subtitle="Everything on the public “Author” page. Empty sections are hidden, so fill in only what you have." />
      <AdminForm action={saveAuthorAction} submitLabel="Save profile" className="max-w-4xl">
        <BiInput label="Name" name="name" value={a?.name ?? E} required />
        <FileUpload name="portrait" label="Portrait photo" kind="image" initial={portrait} hint="Portrait orientation looks best." />
        <BiInput label="One-line introduction" name="intro" value={a?.intro ?? E} area rows={2} />
        <BiInput label="Biography" name="bio" value={a?.bio ?? E} area rows={10} />
        <div className="grid gap-4 md:grid-cols-2">
          <BiInput label="Born" name="birth" value={a?.birth ?? E} />
          <BiInput label="Died (leave empty if living)" name="death" value={a?.death ?? E} />
          <BiInput label="Profession" name="profession" value={a?.profession ?? E} />
          <BiInput label="Languages" name="languages" value={a?.languages ?? E} />
        </div>
        <BiInput label="Known for" name="knownFor" value={a?.knownFor ?? E} />
        <BiInput label="Writing journey" name="writingJourney" value={a?.writingJourney ?? E} area rows={5} />
        <BiInput label="Philosophy" name="philosophy" value={a?.philosophy ?? E} area rows={5} />
        <EntryListEditor name="education" label="Education" initial={plain(a?.education)} />
        <EntryListEditor name="career" label="Career" initial={plain(a?.career)} />
        <EntryListEditor name="achievements" label="Achievements" initial={plain(a?.achievements)} />
        <EntryListEditor name="awards" label="Awards" initial={plain(a?.awards)} />
        <EntryListEditor name="timeline" label="Timeline" initial={plain(a?.timeline)} />
        <EntryListEditor name="otherWorks" label="Other works (each can have a cover picture)" initial={otherWorks} withCover />
        <EntryListEditor name="interviews" label="Interviews" initial={plain(a?.interviews)} />
        <SocialFields value={a?.social ?? {}} />
        <div className="grid gap-4 md:grid-cols-2">
          <Label label="Contact email"><input name="contactEmail" defaultValue={a?.contactEmail ?? ""} className={adminInput} /></Label>
          <Label label="Contact phone"><input name="contactPhone" defaultValue={a?.contactPhone ?? ""} className={adminInput} /></Label>
        </div>
      </AdminForm>
    </>
  );
}
