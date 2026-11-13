import { linkBtnOutline } from "./ui";

/** A plain link to a file download (CSV route handler), not a page. */
export function DownloadLink({ href }: { href: string }) {
  return (
    <a href={href} className={linkBtnOutline} download>Export CSV</a>
  );
}
