import Link from "next/link";
import { adminMessages } from "@/services/admin";
import { Badge, PageHeader, when } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/admin-form";
import { messageAction } from "@/app/admin/actions/people";

export const metadata = { title: "Messages" };
const TABS = ["new", "read", "archived", "all"];

export default async function MessagesAdmin({ searchParams }: PageProps<"/admin/messages">) {
  const s = (await searchParams).status;
  const status = (Array.isArray(s) ? s[0] : s) ?? "new";
  const items = await adminMessages(status);
  return (
    <>
      <PageHeader title="Messages" subtitle="Sent from the contact form. Reply from your own email." />
      <div className="mb-5 flex gap-2">
        {TABS.map((t) => <Link key={t} href={`?status=${t}`} className={`rounded-full border px-3 py-1 text-xs capitalize ${status === t ? "border-gold text-gold-soft" : "border-line text-muted hover:border-gold"}`}>{t}</Link>)}
      </div>
      {items.length === 0 ? <p className="text-sm text-muted">No messages.</p> : (
        <ul className="space-y-4">
          {items.map((m) => (
            <li key={m.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm"><strong>{m.name}</strong> · <a href={`mailto:${m.email}`} className="text-gold">{m.email}</a></p>
                <Badge value={m.status} />
              </div>
              {m.subject && <p className="mt-2 text-sm font-medium">{m.subject}</p>}
              <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
              <p className="mt-2 text-xs text-muted">{when(m.when)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {m.status !== "read" && <ConfirmButton action={messageAction} fields={{ id: m.id, op: "read" }} label="Mark read" />}
                {m.status !== "archived" && <ConfirmButton action={messageAction} fields={{ id: m.id, op: "archived" }} label="Archive" />}
                <ConfirmButton action={messageAction} fields={{ id: m.id, op: "delete" }} label="Delete" confirm="Delete this message?" danger />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
