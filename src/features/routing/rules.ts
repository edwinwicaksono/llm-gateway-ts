export type Market = "ID";

export type Rule = {
  name: string;
  market: Market;
  pattern: RegExp;
  note?: string;
};

// Indonesia (UU PDP No. 27 Tahun 2022)
export const RULES: Rule[] = [
  { name: "NIK", market: "ID", pattern: /\b\d{16}\b/ },
  {
    name: "NPWP",
    market: "ID",
    pattern: /\b\d{15}\b/,
    note: "dicek setelah normalisasi (tanpa titik dan tanda hubung)",
  },
  { name: "no HP ID", market: "ID", pattern: /(\+62|\b0)8\d{7,11}\b/ },
];