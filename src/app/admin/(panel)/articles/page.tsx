import Link from "next/link";
import { adminArticles } from "@/services/admin";
import { Badge, PageHeader, Table, day, linkBtn } from "@/components/admin/ui";

export const metadata = { title: "Journal" };

export default async function ArticlesAdmin() {
  const items = await adminArticles();
  return (
    <>
      <PageHeader title="Journal" subtitle="Essays, interviews, news and literary updates." actions={<Link href="/admin/articles/new" className={linkBtn}>New article</Link>} />
      <Table head={["Title", "Kind", "Date", "Status"]} empty={items.length ? undefined : "No articles yet."}>
        {items.map((a) => (
          <tr key={a.id}>
            <td className="px-4 py-3"><Link href={`/admin/articles/${a.id}`} className="hover:text-gold">{a.title.en || a.title.bn}</Link></td>
            <td className="px-4 py-3 capitalize text-muted">{a.type}</td>
            <td className="px-4 py-3 text-muted">{day(a.publishedAt)}</td>
            <td className="px-4 py-3"><Badge value={a.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
