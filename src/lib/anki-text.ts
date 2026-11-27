import { pinyin } from "pinyin-pro";
import { VOCAB, type VocabEntry } from "./content/vocab";

const catalog = new Map(VOCAB.map(word => [word.hanzi, word]));
const columns = ["Hán tự", "Nghĩa", "Pinyin", "HSK"];

function parseRows(text: string, separator: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  function endRow() {
    if (row.length || field.trim()) rows.push([...row, field]);
    row = [];
    field = "";
  }
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index++;
      } else if (quoted || !field) quoted = !quoted;
      else field += char;
    } else if (!quoted && char === separator) {
      row.push(field);
      field = "";
    } else if (!quoted && char === "\n") endRow();
    else field += char;
  }
  if (quoted) throw new Error("Có trường văn bản chưa đóng dấu ngoặc kép.");
  endRow();
  return rows;
}

export function parseAnkiText(source: string): { cards: VocabEntry[]; skipped: number } {
  const lines = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const headers = new Map<string, string>();
  while (lines[0]?.startsWith("#")) {
    const match = /^#([^:]+):(.*)$/.exec(lines.shift() ?? "");
    if (match) headers.set(match[1].toLowerCase(), match[2]);
  }
  const named = headers.get("separator")?.trim().toLowerCase();
  const separator = named === "tab" ? "\t" : named === "comma" ? "," : named === "semicolon" ? ";" :
    lines[0]?.includes("\t") ? "\t" : ",";
  const rows = parseRows(lines.join("\n"), separator);
  const ignored = new Set(["guid column", "tags column", "deck column", "notetype column"]
    .map(name => Number(headers.get(name)) - 1));
  let skipped = 0;
  const cards = new Map<string, VocabEntry>();
  if (rows[0]?.[0] === columns[0]) rows.shift();
  const html = headers.get("html")?.trim().toLowerCase() === "true";
  const document = html ? window.document.implementation.createHTMLDocument() : null;
  // A template keeps imported markup inert while extracting plain note text.
  const template = document?.createElement("template");
  for (const row of rows) {
    const [hanzi = "", meaningVi = "", pronunciation = "", hsk = ""] = row
      .filter((_, index) => !ignored.has(index)).map(field => {
        if (!template) return field.trim();
        template.innerHTML = field.replace(/<br\s*\/?>/gi, "\n");
        return (template.content.textContent ?? "").trim();
      });
    if (!/\p{Script=Han}/u.test(hanzi) || hanzi.length > 100 || !meaningVi || meaningVi.length > 2000 ||
      pronunciation.length > 500 || cards.has(hanzi)) {
      skipped++;
      continue;
    }
    const known = catalog.get(hanzi);
    cards.set(hanzi, { hanzi, meaningVi, pinyin: pronunciation || known?.pinyin || pinyin(hanzi),
      hskLevel: /^[1-9]$/.test(hsk) ? Number(hsk) : known?.hskLevel ?? 1 });
  }
  return { cards: [...cards.values()], skipped };
}

export function exportAnkiText(cards: VocabEntry[], format: "anki" | "csv") {
  const separator = format === "anki" ? "\t" : ",";
  const row = (fields: (string | number)[]) => fields.map(value => `"${String(value).replaceAll('"', '""')}"`).join(separator);
  const header = format === "anki" ? `#separator:tab\n#html:false\n#columns:${columns.join(separator)}` : row(columns);
  return [header, ...cards.map(card => row([card.hanzi, card.meaningVi, card.pinyin, card.hskLevel]))].join("\n") + "\n";
}
