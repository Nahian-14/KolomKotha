import "server-only";
import JSZip from "jszip";

/** Checks the bytes really are an EPUB: zip magic, correct mimetype, container.xml. */
export async function validateEpubBuffer(buf: Buffer): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (buf.length < 100) return { ok: false, reason: "size" };
  if (buf[0] !== 0x50 || buf[1] !== 0x4b) return { ok: false, reason: "not_zip" };
  try {
    const zip = await JSZip.loadAsync(buf);
    const mime = zip.file("mimetype");
    if (!mime || (await mime.async("string")).trim() !== "application/epub+zip") return { ok: false, reason: "mimetype" };
    if (!zip.file("META-INF/container.xml")) return { ok: false, reason: "container" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "not_zip" };
  }
}

/** A tiny valid EPUB used in sample (dev) mode so the reader can be tried without Storage. */
export async function buildPlaceholderEpub(title: string): Promise<Buffer> {
  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`,
  );
  const esc = (s: string) => s.replace(/[<>&]/g, "");
  const chapters = [1, 2, 3].map((n) => ({
    id: `c${n}`,
    file: `c${n}.xhtml`,
    title: `Chapter ${n}`,
    body: Array.from({ length: 14 }, (_, i) => `<p>Placeholder paragraph ${i + 1} of chapter ${n}. This is sample text so the reader can be tested without a real book. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>`).join(""),
  }));
  for (const c of chapters) {
    zip.file(`OEBPS/${c.file}`, `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${c.title}</title></head><body><h1>${c.title}</h1>${c.body}</body></html>`);
  }
  zip.file(
    "OEBPS/nav.xhtml",
    `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><ol>${chapters.map((c) => `<li><a href="${c.file}">${c.title}</a></li>`).join("")}</ol></nav></body></html>`,
  );
  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">placeholder-epub</dc:identifier><dc:title>${esc(title)}</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">2026-01-01T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${chapters.map((c) => `<item id="${c.id}" href="${c.file}" media-type="application/xhtml+xml"/>`).join("")}</manifest><spine>${chapters.map((c) => `<itemref idref="${c.id}"/>`).join("")}</spine></package>`,
  );
  return zip.generateAsync({ type: "nodebuffer", mimeType: "application/epub+zip" });
}
