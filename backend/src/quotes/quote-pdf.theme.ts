import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Los mismos colores de la interfaz (frontend/src/index.css). */
export const COLOR = {
  brand: '#1F5C99',
  brandSoft: '#E6EFF8',
  primary: '#178A46',
  success: '#067647',
  successSoft: '#E7F6EE',
  background: '#F0F4F8',
  card: '#FFFFFF',
  muted: '#F9FAFB',
  secondary: '#F2F4F7',
  border: '#E6E8EC',
  text: '#111827',
  body: '#344054',
  mutedText: '#6B7280',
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
const FONTS = {
  body: font(400),
  medium: font(500),
  bold: font(700),
  heavy: font(800),
};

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

/** Número de WhatsApp si el teléfono es un celular (Colombia sin indicativo, o internacional con +). */
export function whatsappNumber(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (/^3\d{9}$/.test(digits)) return `57${digits}`;
  if (/^573\d{9}$/.test(digits)) return digits;
  return phone.trim().startsWith('+') &&
    !digits.startsWith('57') &&
    digits.length >= 10
    ? digits
    : null;
}
