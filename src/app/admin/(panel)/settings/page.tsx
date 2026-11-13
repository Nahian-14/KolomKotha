import { getSiteSettings } from "@/services/author";
import { PageHeader, Card } from "@/components/admin/ui";
import { AdminForm, BiInput, Label, adminInput } from "@/components/admin/admin-form";
import { SocialFields } from "@/components/admin/social-fields";
import { saveSettingsAction } from "@/app/admin/actions/content";

export const metadata = { title: "Settings" };

export default async function SettingsAdmin() {
  const s = await getSiteSettings();
  return (
    <>
      <PageHeader title="Settings" />
      <AdminForm action={saveSettingsAction} submitLabel="Save settings" className="max-w-4xl">
        <Card title="Payment instructions (shown to readers after they order)">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Label label="bKash number"><input name="bkashNumber" defaultValue={s.payment.bkashNumber} className={adminInput} /></Label>
              <Label label="Nagad number"><input name="nagadNumber" defaultValue={s.payment.nagadNumber} className={adminInput} /></Label>
            </div>
            <Label label="Bank details (optional)"><textarea name="bankDetails" rows={3} defaultValue={s.payment.bankDetails} className={adminInput} /></Label>
            <BiInput label="Extra instructions" name="instructions" value={s.payment.instructions} area rows={3} />
          </div>
        </Card>
        <Card title="Downloads">
          <Label label="How many times can a reader download each purchased EPUB?"><input name="downloadLimit" inputMode="numeric" defaultValue={s.downloadLimit} className={`${adminInput} max-w-32`} /></Label>
        </Card>
        <Card title="Home page">
          <div className="space-y-4">
            <BiInput label="Headline (empty = default)" name="heroHeadline" value={s.heroHeadline} />
            <BiInput label="Sub-headline" name="heroSubheadline" value={s.heroSubheadline} />
          </div>
        </Card>
        <Card title="Contact & social links">
          <div className="space-y-4">
            <Label label="Public contact email"><input name="contactEmail" defaultValue={s.contactEmail} className={adminInput} /></Label>
            <SocialFields value={s.social} />
          </div>
        </Card>
      </AdminForm>
    </>
  );
}
