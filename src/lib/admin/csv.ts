/** Prefixes cells that start with = + - @ so spreadsheets never run them as formulas. */
export const csvSafe = (v: unknown): string => {
  const s = String(v ?? "");
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};
export const csvCell = (v: unknown): string => `"${csvSafe(v).replace(/"/g, '""')}"`;
