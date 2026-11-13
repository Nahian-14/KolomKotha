import { adminSubscribers } from "@/services/admin";
import { DownloadLink } from "@/components/admin/download-link";
import { Badge, PageHeader, Table, day } from "@/components/admin/ui";

export const metadata = { title: "Subscribers" };

export default async function SubscribersAdmin() {
  const subs = await adminSubscribers();
  return (
    <>
      <PageHeader title="Subscribers" subtitle={`${subs.length} newsletter sign-ups`} actions={<DownloadLink href="/admin/subscribers/export" />} />
      <Table head={["Email", "Language", "Joined", "Status"]} empty={subs.length ? undefined : "No subscribers yet."}>
        {subs.slice(0, 500).map((s) => (
          <tr key={s.email}><td className="px-4 py-3">{s.email}</td><td className="px-4 py-3 uppercase text-muted">{s.locale}</td><td className="px-4 py-3 text-muted">{day(s.when)}</td><td className="px-4 py-3"><Badge value={s.status} /></td></tr>
        ))}
      </Table>
      {subs.length > 500 && <p className="mt-3 text-xs text-muted">Showing the latest 500. Export the CSV for everyone.</p>}
    </>
  );
}
