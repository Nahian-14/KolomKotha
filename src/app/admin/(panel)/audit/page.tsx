import { adminAudit } from "@/services/admin";
import { PageHeader, Table, when } from "@/components/admin/ui";

export const metadata = { title: "Activity log" };

export default async function AuditAdmin() {
  const rows = await adminAudit();
  return (
    <>
      <PageHeader title="Activity log" subtitle="The last 200 important admin actions." />
      <Table head={["When", "Who", "Action", "Details"]} empty={rows.length ? undefined : "Nothing recorded yet."}>
        {rows.map((r) => (
          <tr key={r.id}><td className="px-4 py-3 text-muted">{when(r.when)}</td><td className="px-4 py-3">{r.who}</td><td className="px-4 py-3 font-mono text-xs">{r.action}</td><td className="px-4 py-3 text-muted">{r.summary}</td></tr>
        ))}
      </Table>
    </>
  );
}
