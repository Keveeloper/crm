import PDFDocument from 'pdfkit';
import type { Organization } from '../organizations/organization.entity.js';
import type { BillingPeriod } from '../products/product.entity.js';
import type {
  QuoteDesign,
  QuoteField,
} from '../quote-templates/quote-template.entity.js';
import type { QuoteItem } from './quote-item.entity.js';
import {
  COLOR,
  decimal,
  longDate,
  money,
  registerFonts,
  textOn,
  type FontName,
} from './quote-pdf.theme.js';
import { lineTotals } from './quote-totals.js';
import type { Quote } from './quote.entity.js';

const LEFT = 48;
const TOP = 48;
/** Tamaño carta, con lugar para el pie de página. */
const BOTTOM = 730;
const WIDTH = 516;
const RIGHT = LEFT + WIDTH;
/** Una descripción más larga se recorta: cada producto debe caber en una página. */
const MAX_DESCRIPTION = 400;

const BILLING: Record<BillingPeriod, string> = {
  one_time: 'Pago único',
  monthly: 'Mensual',
  yearly: 'Anual',
};

// Los tipos de pdfkit solo aceptan la lista de las que se activan, pero también sirve para apagarlas.
const NO_LIGATURES = {
  liga: false,
} as unknown as PDFKit.Mixins.OpenTypeFeatures[];

interface TextStyle extends PDFKit.Mixins.TextOptions {
  font?: FontName;
  size?: number;
  color?: string;
}

interface Column {
  label: string;
  width: number;
  value: (item: QuoteItem) => string;
}

/** Un dato opcional: lo que esté vacío no se imprime. */
type Line = string | false | null | undefined;

const join = (separator: string, ...parts: Line[]) =>
  parts.filter(Boolean).join(separator);

/** Genera el PDF de la cotización con el diseño de una plantilla. */
export function quotePdf(
  quote: Quote,
  organization: Organization,
  design: QuoteDesign,
): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'LETTER',
    margins: { top: TOP, left: LEFT, right: LEFT, bottom: 792 - BOTTOM },
    bufferPages: true,
    info: {
      Title: `${design.title} ${quote.number}`,
      Author: organization.name,
    },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  registerFonts(doc);
  new QuoteDocument(doc, quote, organization, design).draw();
  doc.end();
  return result;
}

/** Dibuja de arriba hacia abajo: `y` es la posición actual en la página. */
class QuoteDocument {
  private y = TOP;
  /** Sin logo, el nombre de la empresa va en su lugar y no se repite debajo. */
  private hasLogo = false;

  constructor(
    private readonly doc: PDFKit.PDFDocument,
    private readonly quote: Quote,
    private readonly organization: Organization,
    private readonly design: QuoteDesign,
  ) {}

  draw() {
    this.heading();
    this.companyAndDates();
    this.client();
    this.items();
    this.totals();
    this.notes();
    this.signatures();
    this.footers();
  }

  // ---------- Encabezado ----------

  /** Logo a la izquierda; título y número a la derecha. */
  private heading() {
    const { design, organization: org } = this;
    const logo = design.logo ?? org.logo;
    let height = logo ? this.image(logo, LEFT, TOP, 190, 62) : 0;
    this.hasLogo = height > 0;
    if (!this.hasLogo) {
      const name: TextStyle = {
        font: 'heavy',
        size: 16,
        width: 250,
        height: 42,
        ellipsis: true,
      };
      this.text(org.name, LEFT, TOP, name);
      height = this.heightOf(org.name, name);
    }
    const title: TextStyle = {
      font: 'heavy',
      size: 20,
      color: design.color,
      width: 250,
      align: 'right',
    };
    this.text(design.title, RIGHT - 250, TOP, title);
    const below = TOP + this.heightOf(design.title, title) + 2;
    this.text(this.quote.number, RIGHT - 250, below, {
      font: 'bold',
      size: 11,
      width: 250,
      align: 'right',
    });
    this.y = Math.max(TOP + height, below + 16) + 14;
  }

  /** Datos de la empresa a la izquierda y de la cotización a la derecha. */
  private companyAndDates() {
    const { quote, organization: org } = this;
    const shown = new Set(this.design.companyFields);
    const left = this.lines(
      LEFT,
      this.y,
      290,
      this.hasLogo && shown.has('name') && org.name,
      [
        shown.has('taxId') && org.taxId && `${org.taxIdType} ${org.taxId}`,
        join(
          ', ',
          shown.has('address') && org.address,
          shown.has('city') && org.city,
        ),
        join(
          ' · ',
          shown.has('phone') && org.phone,
          shown.has('email') && org.email,
        ),
        shown.has('website') && org.website,
      ],
    );

    const data: Record<QuoteField, [string, Line]> = {
      date: ['Fecha', longDate(quote.createdAt)],
      validUntil: [
        'Válida hasta',
        quote.validUntil && longDate(quote.validUntil),
      ],
      opportunity: ['Asunto', quote.opportunity?.name],
      preparedBy: ['Elaborada por', quote.createdBy?.name],
    };
    let y = this.y;
    for (const field of this.design.quoteFields) {
      const [label, value] = data[field];
      if (!value) continue;
      const style: TextStyle = { size: 8.5, width: 130, align: 'right' };
      this.text(label, RIGHT - 206, y, {
        size: 8.5,
        color: COLOR.muted,
        width: 70,
      });
      this.text(value, RIGHT - 130, y, style);
      y += this.heightOf(value, style) + 3;
    }
    this.y = Math.max(left, y) + 14;
  }

  private client() {
    const { account, contact } = this.quote.opportunity ?? {};
    const shown = new Set(this.design.clientFields);
    const name = account?.name;
    const lines = [
      shown.has('taxId') &&
        account?.taxId &&
        `${account.taxIdType} ${account.taxId}`,
      join(
        ', ',
        shown.has('address') && account?.address,
        shown.has('city') && account?.city,
      ),
      shown.has('contact') && contact && `Atención: ${contact.name}`,
      join(
        ' · ',
        shown.has('phone') && account?.phone,
        shown.has('email') && (contact?.email ?? account?.email),
      ),
    ];
    const pad = 12;
    const width = WIDTH - pad * 2;
    const height = this.linesHeight(width, name, lines) + 12 + pad * 2 - 2;
    this.doc.roundedRect(LEFT, this.y, WIDTH, height, 6).fill(COLOR.soft);
    this.text('Cliente', LEFT + pad, this.y + pad, {
      size: 7.5,
      color: COLOR.muted,
    });
    this.lines(LEFT + pad, this.y + pad + 12, width, name, lines);
    this.y += height + 18;
  }

  // ---------- Productos y totales ----------

  private items() {
    const columns = this.columns();
    const nameWidth = WIDTH - columns.reduce((sum, c) => sum + c.width, 0);
    const width = nameWidth - 16;
    this.ensure(60);
    this.tableHeader(columns, nameWidth);
    for (const item of this.quote.items ?? []) {
      const name: TextStyle = { font: 'bold', size: 9, width };
      const detail: TextStyle = {
        size: 8,
        color: COLOR.muted,
        width,
        height: MAX_DESCRIPTION,
        ellipsis: true,
      };
      const description = this.design.itemColumns.includes('description')
        ? item.description
        : null;
      const nameHeight = this.heightOf(item.name, name);
      const height =
        nameHeight +
        (description ? this.heightOf(description, detail) + 2 : 0) +
        16;
      if (this.ensure(height)) this.tableHeader(columns, nameWidth);
      const top = this.y + 8;
      this.text(item.name, LEFT + 8, top, name);
      if (description)
        this.text(description, LEFT + 8, top + nameHeight + 2, detail);
      this.cells(columns, nameWidth, top, (c) => c.value(item), { size: 9 });
      this.y += height;
      this.doc.rect(LEFT, this.y - 0.4, WIDTH, 0.75).fill(COLOR.border);
    }
  }

  private columns(): Column[] {
    const shown = new Set(this.design.itemColumns);
    const columns: (Column | false)[] = [
      shown.has('quantity') && {
        label: 'Cant.',
        width: 42,
        value: (i) => decimal(i.quantity),
      },
      shown.has('unitPrice') && {
        label: 'Precio unit.',
        width: 78,
        value: (i) => money(i.unitPrice),
      },
      shown.has('billing') && {
        label: 'Cobro',
        width: 66,
        value: (i) => i.condition ?? BILLING[i.billingPeriod],
      },
      shown.has('discount') &&
        this.quote.discount > 0 && {
          label: 'Desc.',
          width: 42,
          value: (i) => (i.discountRate ? `${decimal(i.discountRate)}%` : '—'),
        },
      shown.has('tax') && {
        label: 'IVA',
        width: 38,
        value: (i) => `${decimal(i.taxRate)}%`,
      },
      { label: 'Valor', width: 88, value: (i) => money(lineTotals(i).net) },
    ];
    return columns.filter((c) => !!c);
  }

  private tableHeader(columns: Column[], nameWidth: number) {
    const { color } = this.design;
    const style: TextStyle = { font: 'bold', size: 8.5, color: textOn(color) };
    this.doc.rect(LEFT, this.y, WIDTH, 24).fill(color);
    this.text('Descripción', LEFT + 8, this.y + 7, style);
    this.cells(columns, nameWidth, this.y + 7, (c) => c.label, style);
    this.y += 24;
  }

  private cells(
    columns: Column[],
    nameWidth: number,
    y: number,
    value: (c: Column) => string,
    style: TextStyle,
  ) {
    const { font = 'body', size = 9 } = style;
    let x = LEFT + nameWidth;
    for (const column of columns) {
      const text = value(column);
      const width = column.width - 8;
      this.text(text, x, y, {
        ...style,
        size: this.fit(text, font, size, width),
        width,
        align: 'right',
      });
      x += column.width;
    }
  }

  private totals() {
    const { subtotal, discount, tax, total } = this.quote;
    const rows = [['Subtotal', money(subtotal)]];
    if (discount > 0) rows.push(['Descuento', `-${money(discount)}`]);
    rows.push(['IVA', money(tax)]);
    this.ensure(rows.length * 16 + 36);
    this.y += 10;
    const left = RIGHT - 230;
    for (const [label, value] of rows) {
      this.text(label, left + 8, this.y, {
        size: 9,
        color: COLOR.muted,
        width: 80,
      });
      this.text(value, RIGHT - 138, this.y, {
        size: 9,
        width: 130,
        align: 'right',
      });
      this.y += 16;
    }
    this.doc.rect(left, this.y, 230, 26).fill(this.design.color);
    const color = textOn(this.design.color);
    const value = money(total);
    const size = this.fit(value, 'bold', 11, 128);
    this.text('Total (COP)', left + 8, this.y + 7, {
      font: 'bold',
      color,
      size: 9.5,
      width: 80,
    });
    this.text(value, RIGHT - 138, this.y + 6, {
      font: 'bold',
      color,
      size,
      width: 130,
      align: 'right',
    });
    this.y += 26;
  }

  private notes() {
    const notes = this.quote.notes?.trim();
    if (!notes || !this.design.showNotes) return;
    this.y += 20;
    this.ensure(44);
    this.text('Notas y condiciones', LEFT, this.y, { font: 'bold', size: 9 });
    // Si no caben, pdfkit las continúa en otra página.
    this.text(notes, LEFT, this.y + 15, {
      size: 8.5,
      width: WIDTH,
      lineGap: 1.5,
    });
    this.y = this.doc.y;
  }

  // ---------- Firmas y pie ----------

  private signatures() {
    const { signature, signerName, signerRole, clientSignature } = this.design;
    const signs = !!(signature || signerName || signerRole);
    if (!signs && !clientSignature) return;
    this.y += 28;
    this.ensure(134);
    const width = 230;
    const line = this.y + 58;
    if (signs) {
      if (signature) this.image(signature, LEFT, this.y, width, 54, 'bottom');
      this.signatureLine(LEFT, line, width);
      this.lines(LEFT, line + 7, width, signerName, [
        signerRole,
        this.organization.name,
      ]);
    }
    if (clientSignature) {
      const x = signs ? RIGHT - width : LEFT;
      this.signatureLine(x, line, width);
      this.text('Firma del cliente', x, line + 7, { font: 'bold', size: 10 });
      let y = line + 26;
      for (const label of ['Nombre', 'Documento', 'Fecha']) {
        this.text(label, x, y, { size: 8.5, color: COLOR.muted });
        this.signatureLine(x + 54, y + 11, width - 54);
        y += 17;
      }
    }
  }

  private signatureLine(x: number, y: number, width: number) {
    this.doc.rect(x, y, width, 0.6).fill(COLOR.muted);
  }

  private footers() {
    const { doc, quote, design } = this;
    const { count } = doc.bufferedPageRange();
    for (let page = 0; page < count; page++) {
      doc.switchToPage(page);
      // Sin margen: si no, escribir en el pie agrega otra página.
      doc.page.margins.bottom = 0;
      this.text(
        `${design.title} ${quote.number} · Página ${page + 1} de ${count}`,
        LEFT,
        754,
        {
          size: 7.5,
          color: COLOR.muted,
          width: WIDTH,
          align: 'center',
        },
      );
    }
  }

  // ---------- Piezas ----------

  /** Pasa a otra página si no caben `height` puntos. Devuelve si pasó. */
  private ensure(height: number) {
    if (this.y + height <= BOTTOM) return false;
    this.doc.addPage();
    this.y = TOP;
    return true;
  }

  /** Un nombre y sus datos debajo, uno por línea. Devuelve dónde termina. */
  private lines(
    x: number,
    y: number,
    width: number,
    title: Line,
    lines: Line[],
  ) {
    for (const [text, style] of this.lineStyles(width, title, lines)) {
      this.text(text, x, y, style);
      y += this.heightOf(text, style) + 2;
    }
    return y;
  }

  private linesHeight(width: number, title: Line, lines: Line[]) {
    return this.lineStyles(width, title, lines).reduce(
      (sum, [text, style]) => sum + this.heightOf(text, style) + 2,
      0,
    );
  }

  private lineStyles(width: number, title: Line, lines: Line[]) {
    const rows: [string, TextStyle][] = title
      ? [[title, { font: 'bold', size: 10, width }]]
      : [];
    for (const line of lines)
      if (line) rows.push([line, { size: 8.5, color: COLOR.muted, width }]);
    return rows;
  }

  /** Dibuja la imagen sin deformarla. Devuelve su alto, o 0 si está dañada. */
  private image(
    dataUrl: string,
    x: number,
    y: number,
    maxWidth: number,
    maxHeight: number,
    align?: 'bottom',
  ) {
    try {
      // `openImage` existe en pdfkit, pero no está en sus tipos.
      const image = (
        this.doc as unknown as {
          openImage(src: Buffer): { width: number; height: number };
        }
      ).openImage(Buffer.from(dataUrl.split(',')[1], 'base64'));
      const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      const top = align === 'bottom' ? y + maxHeight - height : y;
      this.doc.image(image as unknown as PDFKit.Mixins.ImageSrc, x, top, {
        width,
        height,
      });
      return height;
    } catch {
      return 0;
    }
  }

  private text(
    value: string,
    x: number,
    y: number,
    { font = 'body', size = 9, color = COLOR.text, ...options }: TextStyle,
  ) {
    this.doc
      .font(font)
      .fontSize(size)
      .fillColor(color)
      // Sin ligaduras: con ellas, "fi" se pierde al copiar o buscar texto en el PDF.
      .text(value, x, y, { features: NO_LIGATURES, ...options });
  }

  private heightOf(
    value: string,
    { font = 'body', size = 9, ...options }: TextStyle,
  ) {
    const { height, ...rest } = options;
    const measured = this.doc
      .font(font)
      .fontSize(size)
      .heightOfString(value, { features: NO_LIGATURES, ...rest });
    return height ? Math.min(measured, Number(height)) : measured;
  }

  /** Mayor tamaño (hasta `max`) con el que el texto cabe en una línea. */
  private fit(value: string, font: FontName, max: number, width: number) {
    const measured = this.doc.font(font).fontSize(max).widthOfString(value) + 1;
    return measured > width ? (max * width) / measured : max;
  }
}
