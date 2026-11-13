import Link from "next/link";
import { adminCustomers } from "@/services/admin";
import { Badge, PageHeader, Table, day } from "@/components/admin/ui";
import { adminBtnOutline, adminInput } from "@/components/admin/admin-form";

export const metadata = { title: "Customers" };

export default async function CustomersAdmin({ searchParams }: PageProps<"/admin/customers">) {
  const q = (await searchParams).q;
  const query = Array.isArray(q) ? q[0] : q;
  const users = await adminCustomers(query);
  return (
    <>
      <PageHeader title="Customers" subtitle="Registered readers." actions={
        <form className="flex gap-2"><input name="q" defaultValue={query} placeholder="Search name or email" className={`${adminInput} w-64`} /><button className={adminBtnOutline}>Search</button></form>
      } />
      <Table head={["Name", "Email", "Joined", "Books owned", "Status"]} empty={users.length ? undefined : "No customers found."}>
        {users.map((u) => (
          <tr key={u.id}>
            <td className="px-4 py-3"><Link href={`/admin/customers/${u.id}`} className="hover:text-gold">{u.name || "—"}</Link></td>
            <td className="px-4 py-3">{u.email}</td>
            <td className="px-4 py-3 text-muted">{day(u.joined)}</td>
            <td className="px-4 py-3">{u.books}</td>
            <td className="px-4 py-3"><Badge value={u.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
