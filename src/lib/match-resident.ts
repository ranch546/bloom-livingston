/** Runs in the browser. Compares OCR or sample text to the account. Does not send the text anywhere. */

const STREET_SKIP = new Set(["st", "street", "ave", "avenue", "rd", "road", "dr", "drive", "ln", "lane", "ct", "court", "nj", "the", "apt", "unit", "block"]);

export function findSensitive(text: string): string | null {
  if (/\b\d{3}-\d{2}-\d{4}\b/.test(text)) return "a Social Security number";
  if (/\b\d{9,}\b/.test(text)) return "a long identification or account number";
  if (/\b(social security|ssn|driver'?s? license|passport|account number|routing number)\b/i.test(text)) return "a sensitive label (SSN, ID, or account)";
  return null;
}

export function matchResident(text: string, person: { name: string; street: string | null; zip: string; block: string | null }) {
  const t = text.toLowerCase();
  const nameTokens = person.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 1);
  const nameOk = nameTokens.length > 0 && nameTokens.every((tok) => t.includes(tok));
  const zipOk = person.zip.length > 0 && t.includes(person.zip);
  let streetOk = true;
  if (person.street && person.street.trim()) {
    const tokens = person.street.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STREET_SKIP.has(w));
    streetOk = tokens.length === 0 || tokens.some((tok) => t.includes(tok));
  }
  const blockOk = !person.block || t.includes(person.block);
  return { nameOk, zipOk, streetOk, blockOk, ok: nameOk && zipOk && streetOk && blockOk };
}
