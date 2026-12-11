import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Colores del diseño de la cotización. */
export const COLOR = {
  blue: '#27568E',
  navy: '#0F2542',
  sky: '#7CC3DC',
  green: '#3A8250',
  greenBar: '#419156',
  mint: '#8FD3A0',
  greenSoft: '#E1F2E6',
  blueSoft: '#DCE8F6',
  blueDark: '#1D4270',
  heroText: '#C9D6E8',
  text: '#16233A',
  body: '#4A5568',
  muted: '#7B8798',
  border: '#D8DEE8',
  panel: '#F1F3F8',
  white: '#FFFFFF',
} as const;

const font = (file: string) =>
  readFileSync(fileURLToPath(import.meta.resolve(`@fontsource/${file}`)));

/** Fuentes del diseño: Archivo para títulos y Figtree para el texto. */
const FONTS = {
  title: font('archivo/files/archivo-latin-600-normal.woff'),
  titleBold: font('archivo/files/archivo-latin-800-normal.woff'),
  body: font('figtree/files/figtree-latin-400-normal.woff'),
  medium: font('figtree/files/figtree-latin-500-normal.woff'),
  bold: font('figtree/files/figtree-latin-700-normal.woff'),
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
