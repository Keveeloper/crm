import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const COLOR = {
  text: '#111827',
  muted: '#6B7280',
  border: '#E6E8EC',
  soft: '#F7F8FA',
  white: '#FFFFFF',
} as const;

const font = (weight: number) =>
  readFileSync(
    fileURLToPath(
      import.meta.resolve(
        `@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-${weight}-normal.woff`,
      ),
    ),
  );

/** La misma fuente de la interfaz. */
const FONTS = { body: font(400), bold: font(700), heavy: font(800) };

export type FontName = keyof typeof FONTS;

export function registerFonts(doc: PDFKit.PDFDocument) {
  for (const [name, data] of Object.entries(FONTS))
    doc.registerFont(name, data);
}

export const money = (value: number) =>
  `$${new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)}`;

export const decimal = (value: number) => String(value).replace('.', ',');

export const longDate = (value: string | Date) =>
  new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'long',
    // Las fechas sin hora se leen en UTC para que no se corran un día.
    timeZone: typeof value === 'string' ? 'UTC' : 'America/Bogota',
  }).format(new Date(value));

/** Blanco o negro, el que mejor se lea sobre el color. */
export function textOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? COLOR.text : COLOR.white;
}
