const PHONE_COLUMNS = new Set(["phone", "phone_e164", "phone_number"]);
const PLAIN_PHONE = /^\+?[\d ]+$/;

/**
 * Stops spreadsheet apps from running a cell as a formula: such values get a leading apostrophe.
 * A phone column holding only digits, spaces and a leading + is left as typed.
 */
export function csvCell(value: unknown, column?: string): string {
  let text = String(value ?? "");
  const plainPhone = column !== undefined && PHONE_COLUMNS.has(column) && PLAIN_PHONE.test(text);
  if (!plainPhone && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  const first = rows[0];
  if (!first) return "";
  const cols = Object.keys(first);
  return [cols.map((c) => csvCell(c)).join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c], c)).join(","))].join("\n");
}
