import PDFDocument from 'pdfkit';
import type { Organization } from '../organizations/organization.entity.js';
import type { BillingPeriod } from '../products/product.entity.js';
import type { ProposalBlock } from '../products/proposal.js';
import type { QuoteItem } from './quote-item.entity.js';
import {
  COLOR,
  decimal,
  longDate,
  money,
  registerFonts,
  whatsappNumber,
  type FontName,
} from './quote-pdf.theme.js';
import { lineTotals } from './quote-totals.js';
import type { Quote, QuoteProposal } from './quote.entity.js';

const LEFT = 36;
const WIDTH = 523;
const RIGHT = LEFT + WIDTH;
const HEADER = 46;
const CONTENT_TOP = HEADER + 16;
const CONTENT_BOTTOM = 800;
/** Espacio interno de las tarjetas y entre ellas. */
const PAD = 14;
const GAP = 10;
const INNER = WIDTH - PAD * 2;

const CONDITION: Record<BillingPeriod, string> = {
  one_time: 'Pago único',
  monthly: 'Mensual',
  yearly: 'Anual',
};
const PRICE_LABEL: Record<BillingPeriod, string> = {
  one_time: 'Valor',
  monthly: 'Licencia mensual',
  yearly: 'Licencia anual',
};
const PRICE_UNIT: Record<BillingPeriod, string> = {
  one_time: 'COP',
  monthly: 'COP al mes',
  yearly: 'COP al año',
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

/** Genera el PDF con el estilo del CRM, el logo de la empresa y la propuesta del producto. */
export function quotePdf(
  quote: Quote,
  organization: Organization,
  proposal: QuoteProposal | null,
): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 0,
    bufferPages: true,
    info: { Title: `Cotización ${quote.number}`, Author: organization.name },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  registerFonts(doc);
  new QuoteDocument(doc, quote, organization, proposal).draw();
  doc.end();
  return result;
}

/** Dibuja de arriba hacia abajo: `y` es la posición actual en la página. */
class QuoteDocument {
  private y = CONTENT_TOP;

  constructor(
    private readonly doc: PDFKit.PDFDocument,
    private readonly quote: Quote,
    private readonly organization: Organization,
    private readonly proposal: QuoteProposal | null,
  ) {}

  draw() {
    this.header();
    this.heading();
    this.summary();
    if (this.proposal) {
      this.hero(this.proposal);
      this.modules(this.proposal.modules ?? []);
      this.benefits(this.proposal.benefits ?? []);
      this.extras(this.proposal);
      this.newPage();
    }
    this.investment();
    this.notes();
    this.steps(this.proposal?.steps ?? []);
    this.callToAction();
    this.signatures();
    this.legal();
    this.footers();
  }

  // ---------- Encabezado y datos ----------

  private newPage() {
    this.doc.addPage();
    this.header();
    this.y = CONTENT_TOP;
  }

  /** Pasa a otra página si no caben `height` puntos. */
  private ensure(height: number) {
    if (this.y + height > CONTENT_BOTTOM) this.newPage();
  }

  /** Fondo gris y barra azul, como en la aplicación. */
  private header() {
    const { doc } = this;
    doc.rect(0, 0, doc.page.width, doc.page.height).fill(COLOR.background);
    doc.rect(0, 0, doc.page.width, HEADER).fill(COLOR.brand);
    if (!this.logo())
      this.text(this.organization.name, LEFT, 15.5, {
        font: 'heavy',
        size: 12,
        color: COLOR.white,
        width: 300,
        height: 16,
        ellipsis: true,
      });
    // En la primera página el número ya sale en el título.
    if (doc.bufferedPageRange().count === 1) return;
    this.text(`Cotización ${this.quote.number}`, RIGHT - 200, 17.5, {
      font: 'bold',
      size: 9,
      color: COLOR.white,
      width: 200,
      align: 'right',
    });
  }

  /** Logo sobre blanco, igual que en la aplicación. Si la imagen está dañada, sale el nombre. */
  private logo(): boolean {
    const { logo } = this.organization;
    if (!logo) return false;
    try {
      // `openImage` existe en pdfkit, pero no está en sus tipos.
      const image = (
        this.doc as unknown as {
          openImage(src: Buffer): { width: number; height: number };
        }
      ).openImage(Buffer.from(logo.split(',')[1], 'base64'));
      const scale = Math.min(110 / image.width, 20 / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      this.doc
        .roundedRect(LEFT, 8, width + 16, HEADER - 16, 7)
        .fill(COLOR.white);
      this.doc.image(
        image as unknown as PDFKit.Mixins.ImageSrc,
        LEFT + 8,
        (HEADER - height) / 2,
        { width, height },
      );
      return true;
    } catch {
      return false;
    }
  }

  private heading() {
    const account = this.quote.opportunity?.account?.name;
    this.text(
      ['Cotización', account].filter(Boolean).join(' · '),
      LEFT,
      this.y,
      {
        size: 8,
        color: COLOR.mutedText,
        width: WIDTH,
        height: 11,
        ellipsis: true,
      },
    );
    this.text(this.quote.number, LEFT, this.y + 11, {
      font: 'heavy',
      size: 17,
    });
    this.y += 40;
  }

  /** Para quién es, fecha, vigencia y moneda. */
  private summary() {
    const { quote } = this;
    const { account, contact } = quote.opportunity ?? {};
    const cells = [
      { label: 'Preparada para', x: 0, width: 165, value: account?.name ?? '' },
      { label: 'Fecha', x: 175, width: 115, value: longDate(quote.createdAt) },
      {
        label: 'Válida hasta',
        x: 300,
        width: 115,
        value: quote.validUntil ? longDate(quote.validUntil) : '—',
      },
      { label: 'Moneda', x: 425, width: 70, value: 'Pesos (COP)' },
    ];
    const value = (i: number): TextStyle => ({
      font: i ? 'medium' : 'bold',
      size: 8.5,
      color: i ? COLOR.text : COLOR.brand,
      width: cells[i].width,
    });
    const detail: TextStyle = {
      size: 7.2,
      color: COLOR.mutedText,
      width: cells[0].width,
      height: 20,
      ellipsis: true,
    };
    const details = [
      account?.taxId && `NIT ${account.taxId}`,
      contact?.email ?? contact?.name,
    ].filter((line) => !!line) as string[];
    const top = this.card(
      null,
      12 +
        this.heightOf(cells[0].value, value(0)) +
        details.reduce((sum, line) => sum + this.heightOf(line, detail) + 1, 0),
    );
    // La primera celda va de última: debajo de ella siguen el NIT y el correo.
    for (const i of [1, 2, 3, 0]) {
      const x = LEFT + PAD + cells[i].x;
      this.text(cells[i].label, x, top, {
        font: 'medium',
        size: 7,
        color: COLOR.mutedText,
      });
      this.text(cells[i].value, x, top + 12, value(i));
    }
    for (const line of details)
      this.text(line, LEFT + PAD, this.doc.y + 1, detail);
  }

  // ---------- Propuesta del producto ----------

  private hero(p: QuoteProposal) {
    const { doc } = this;
    const item = this.quote.items?.find((i) => i.position === p.position);
    const x = LEFT + 18;
    const width = item ? 310 : WIDTH - 36;
    const title: TextStyle = { font: 'heavy', size: 17, width, lineGap: 1 };
    const intro: TextStyle = {
      size: 8,
      color: COLOR.body,
      width: Math.min(width, 300),
      lineGap: 2,
    };
    const kickerHeight = p.kicker ? 15 : 0;
    const titleHeight = this.heightOf(
      [p.title, p.highlight].filter(Boolean).join(' '),
      title,
    );
    const introHeight = p.intro ? this.heightOf(p.intro, intro) + 6 : 0;
    const tags = this.layoutChips(p.tags ?? [], width);
    const tagsHeight = tags.height ? tags.height + 9 : 0;
    const inner = kickerHeight + titleHeight + introHeight + tagsHeight;
    const height = Math.max(item ? 116 : 0, inner + 32);
    this.ensure(height);
    const top = this.y;
    doc.roundedRect(LEFT, top, WIDTH, height, 12).fill(COLOR.brandSoft);

    let y = top + (height - inner) / 2;
    if (p.kicker)
      this.text(p.kicker, x, y, {
        font: 'bold',
        size: 8,
        color: COLOR.brand,
        width,
      });
    y += kickerHeight;
    this.text(p.title + (p.highlight ? ' ' : ''), x, y, {
      ...title,
      continued: !!p.highlight,
    });
    if (p.highlight) doc.fillColor(COLOR.brand).text(p.highlight);
    y += titleHeight;
    if (p.intro) this.text(p.intro, x, y + 4, intro);
    y += introHeight + 9;
    this.chips(tags.chips, x, y, COLOR.white, COLOR.brand);

    if (item) this.priceCard(item, p.priceNote, top, height);
    this.y = top + height + GAP;
  }

  private priceCard(
    item: QuoteItem,
    note: string | null | undefined,
    top: number,
    height: number,
  ) {
    const width = 150;
    const x = RIGHT - width - 10;
    const price = money(lineTotals(item).net);
    const centered = { width, align: 'center' } as const;
    let y = top + (height - (note ? 74 : 48)) / 2;
    this.box(x, top + 10, width, height - 20);
    this.text(PRICE_LABEL[item.billingPeriod], x, y, {
      ...centered,
      font: 'medium',
      size: 7.5,
      color: COLOR.mutedText,
    });
    y += 11;
    this.text(price, x, y, {
      ...centered,
      font: 'heavy',
      size: this.fit(price, 'heavy', 22, width - 20),
      color: COLOR.primary,
    });
    y += 28;
    this.text(
      PRICE_UNIT[item.billingPeriod] + (item.taxRate ? ' + IVA' : ''),
      x,
      y,
      { ...centered, size: 7.5, color: COLOR.mutedText },
    );
    if (!note) return;
    y += 17;
    const size = this.fit(note, 'bold', 7, width - 36);
    const badge = this.doc.font('bold').fontSize(size).widthOfString(note) + 16;
    this.doc
      .roundedRect(x + (width - badge) / 2, y, badge, 17, 8.5)
      .fill(COLOR.successSoft);
    this.text(note, x, y + 4.2, {
      ...centered,
      font: 'bold',
      size,
      color: COLOR.success,
    });
  }

  private modules(modules: ProposalBlock[]) {
    if (!modules.length) return;
    const gap = 7;
    const width = (INNER - gap * 2) / 3;
    const title: TextStyle = { font: 'bold', size: 8.2, width: width - 20 };
    const text: TextStyle = {
      size: 7.2,
      color: COLOR.mutedText,
      width: width - 20,
      lineGap: 1.4,
    };
    const rows: { blocks: ProposalBlock[]; height: number }[] = [];
    for (let i = 0; i < modules.length; i += 3) {
      const blocks = modules.slice(i, i + 3);
      const heights = blocks.map(
        (m) =>
          this.heightOf(m.title, title) +
          (m.text ? this.heightOf(m.text, text) + 2 : 0) +
          17,
      );
      rows.push({ blocks, height: Math.max(...heights) });
    }
    let y = this.card(
      'Módulos y funcionalidades incluidas',
      rows.reduce((sum, row) => sum + row.height + gap, -gap),
    );
    for (const { blocks, height } of rows) {
      blocks.forEach((m, i) => {
        const x = LEFT + PAD + i * (width + gap);
        this.box(x, y, width, height, COLOR.muted, 8);
        this.text(m.title, x + 10, y + 8.5, title);
        if (m.text) this.text(m.text, x + 10, this.doc.y + 2, text);
      });
      y += height + gap;
    }
  }

  private benefits(benefits: string[]) {
    if (!benefits.length) return;
    const width = (INNER - 14) / 2;
    const text: TextStyle = {
      size: 7.6,
      color: COLOR.body,
      width: width - 20,
      lineGap: 1.6,
    };
    const rows: { items: string[]; height: number }[] = [];
    for (let i = 0; i < benefits.length; i += 2) {
      const items = benefits.slice(i, i + 2);
      const heights = items.map((b) => this.heightOf(b, text) + 1.5);
      rows.push({ items, height: Math.max(13, ...heights) });
    }
    let y = this.card(
      'Lo que gana su operación',
      rows.reduce((sum, row) => sum + row.height + 5, -5),
    );
    for (const { items, height } of rows) {
      items.forEach((benefit, column) => {
        const x = LEFT + PAD + column * (width + 14);
        this.doc.circle(x + 6.5, y + 6.5, 6.5).fill(COLOR.successSoft);
        this.doc
          .moveTo(x + 4, y + 6.7)
          .lineTo(x + 5.8, y + 8.5)
          .lineTo(x + 9.2, y + 4.8)
          .lineWidth(1.2)
          .lineCap('round')
          .stroke(COLOR.success);
        this.text(benefit, x + 19, y + 1.5, text);
      });
      y += height + 5;
    }
  }

  private extras({ extras = [], extrasNote, highlight }: QuoteProposal) {
    if (!extras.length) return;
    const { chips, height } = this.layoutChips(extras, INNER);
    const note: TextStyle = {
      size: 7.2,
      color: COLOR.mutedText,
      width: INNER,
      lineGap: 1.4,
    };
    const top = this.card(
      `No incluido en el plan${highlight ? ` ${highlight}` : ''}`,
      height + (extrasNote ? this.heightOf(extrasNote, note) + 8 : 0),
    );
    this.chips(chips, LEFT + PAD, top, COLOR.secondary, COLOR.body);
    if (extrasNote) this.text(extrasNote, LEFT + PAD, top + height + 8, note);
  }

  // ---------- Inversión ----------

  private investment() {
    const items = this.quote.items ?? [];
    // Las columnas de cantidad, descuento e IVA solo salen si hacen falta.
    const hasQuantity = items.some((i) => i.quantity !== 1);
    const hasDiscount = this.quote.discount > 0;
    const hasTax = this.quote.tax > 0;
    const optional = [
      hasQuantity && {
        label: 'Cant.',
        width: 38,
        value: (i: QuoteItem) => decimal(i.quantity),
      },
      (hasQuantity || hasDiscount) && {
        label: 'Precio unit.',
        width: 72,
        value: (i: QuoteItem) => money(i.unitPrice),
      },
      hasDiscount && {
        label: 'Desc.',
        width: 38,
        value: (i: QuoteItem) =>
          i.discountRate ? `${decimal(i.discountRate)}%` : '—',
      },
      hasTax && {
        label: 'IVA',
        width: 34,
        value: (i: QuoteItem) => `${decimal(i.taxRate)}%`,
      },
    ].filter((c) => !!c);
    const compact = optional.length > 0;
    const valueWidth = compact ? 96 : 111;
    const conditionWidth = compact ? 80 : 142;
    const nameWidth =
      WIDTH -
      valueWidth -
      conditionWidth -
      optional.reduce((sum, c) => sum + c.width, 0);

    // Borde de la tabla en cada página; `top` es donde empieza.
    let top = this.y;
    const outline = () =>
      this.doc
        .roundedRect(LEFT, top, WIDTH, this.y - top, 12)
        .lineWidth(0.75)
        .stroke(COLOR.border);
    const breakPage = () => {
      outline();
      this.newPage();
      top = this.y;
      header();
    };

    const row = (
      cells: { text: string; style?: TextStyle }[],
      fill: string,
      detail?: string | null,
      last = false,
    ) => {
      const widths = [
        nameWidth,
        ...optional.map((c) => c.width),
        valueWidth,
        conditionWidth,
      ];
      const style = (i: number): TextStyle => ({
        size: 8,
        color: COLOR.text,
        lineGap: 1.5,
        ...cells[i].style,
        width: widths[i] - (i === 0 ? PAD + 8 : 8),
      });
      const detailStyle: TextStyle = {
        size: 7,
        color: COLOR.body,
        width: nameWidth - PAD - 8,
        lineGap: 1.5,
        // Una descripción larguísima se recorta para que quepa en la página.
        height: 480,
        ellipsis: true,
      };
      const detailHeight = detail
        ? Math.min(480, this.heightOf(detail, detailStyle)) + 2
        : 0;
      const heights = cells.map((c, i) => this.heightOf(c.text, style(i)));
      const height =
        Math.max(heights[0] + detailHeight, ...heights.slice(1)) + 16;
      if (this.y + height > CONTENT_BOTTOM) {
        breakPage();
      }
      if (last) {
        // Esquinas redondeadas solo abajo.
        this.doc.save();
        this.doc.rect(LEFT, this.y, WIDTH, height).clip();
        this.doc
          .roundedRect(LEFT, this.y - 20, WIDTH, height + 20, 12)
          .fill(fill);
        this.doc.restore();
      } else {
        this.doc.rect(LEFT, this.y, WIDTH, height).fill(fill);
      }
      this.rule(this.y);
      let x = LEFT;
      cells.forEach((cell, i) => {
        const offset = detail ? 8 : (height - heights[i]) / 2 + 0.5;
        this.text(
          cell.text,
          x + (i === 0 ? PAD : 4),
          this.y + offset,
          style(i),
        );
        if (i === 0 && detail)
          this.text(detail, x + PAD, this.doc.y + 1, detailStyle);
        x += widths[i];
      });
      this.y += height;
    };

    const header = (title = '') => {
      const { doc } = this;
      const titleHeight = title ? 34 : 0;
      const height = titleHeight + 22;
      doc.save();
      // Esquinas redondeadas solo arriba.
      doc.rect(LEFT, this.y, WIDTH, height).clip();
      doc.roundedRect(LEFT, this.y, WIDTH, height + 20, 12).fill(COLOR.card);
      if (title) {
        this.cardTitle(title, this.y);
        this.y += titleHeight;
        this.rule(this.y);
        doc.rect(LEFT, this.y, WIDTH, 22).fill(COLOR.muted);
      } else doc.roundedRect(LEFT, this.y, WIDTH, 42, 12).fill(COLOR.muted);
      doc.restore();
      this.rule(this.y + 22);
      const labels = [
        'Concepto',
        ...optional.map((c) => c.label),
        'Valor',
        'Condición',
      ];
      const widths = [
        nameWidth,
        ...optional.map((c) => c.width),
        valueWidth,
        conditionWidth,
      ];
      let x = LEFT;
      labels.forEach((label, i) => {
        this.text(label, x + (i === 0 ? PAD : 4), this.y + 6.5, {
          font: 'bold',
          size: 7.2,
          color: COLOR.mutedText,
          lineBreak: false,
        });
        x += widths[i];
      });
      this.y += 22;
    };

    this.ensure(110);
    top = this.y;
    header('Inversión y condiciones comerciales');
    items.forEach((item) => {
      const { net } = lineTotals(item);
      row(
        [
          {
            text: item.name,
            style: { font: item.description ? 'medium' : 'body' },
          },
          ...optional.map((c) => ({ text: c.value(item) })),
          {
            text: net ? `${money(net)} COP` : 'Incluido',
            style: { font: 'bold' },
          },
          { text: item.condition || CONDITION[item.billingPeriod] },
        ],
        COLOR.card,
        item.description,
      );
    });

    const { subtotal, discount, tax, total } = this.quote;
    const blanks = optional.map(() => ({ text: '' }));
    const sum = (label: string, value: string, strong = false, note = '') => {
      const style: TextStyle = strong
        ? { font: 'bold', size: 9, color: COLOR.brand }
        : { color: COLOR.mutedText };
      row(
        [
          { text: label, style },
          ...blanks,
          {
            text: value,
            style: {
              ...style,
              size: this.fit(value, 'bold', style.size ?? 8, valueWidth - 10),
            },
          },
          { text: note, style },
        ],
        strong ? COLOR.brandSoft : COLOR.card,
        null,
        strong,
      );
    };
    // Que el total no quede solo en otra página sin su desglose.
    const breakdown =
      Number(hasDiscount || hasTax) + Number(hasDiscount) + Number(hasTax) + 1;
    if (this.y + breakdown * 30 > CONTENT_BOTTOM) {
      breakPage();
    }
    if (hasDiscount || hasTax) sum('Subtotal', `${money(subtotal)} COP`);
    if (hasDiscount) sum('Descuento', `- ${money(discount)} COP`);
    if (hasTax) sum('IVA', `${money(tax)} COP`);
    const totalLabel = this.totalLabel();
    sum(
      totalLabel,
      `${money(total)} COP`,
      true,
      // Si se mezclan cobros (mensual y único), la condición del plan no aplica al total.
      (totalLabel !== 'Total' && this.proposal?.totalNote) || '',
    );
    outline();
    this.y += GAP;
  }

  /** "Total mensual" solo si todo lo que se cobra es mensual. */
  private totalLabel() {
    const periods = new Set(
      (this.quote.items ?? [])
        .filter((i) => lineTotals(i).net > 0)
        .map((i) => i.billingPeriod),
    );
    if (periods.size !== 1) return 'Total';
    if (periods.has('monthly')) return 'Total mensual';
    return periods.has('yearly') ? 'Total anual' : 'Total';
  }

  /** Notas, párrafo a párrafo: si no caben, siguen en otra tarjeta en la página siguiente. */
  private notes() {
    const paragraphs = this.quote.notes?.trim().split(/\r?\n/) ?? [];
    if (!paragraphs.length) return;
    const style: TextStyle = {
      size: 7.4,
      color: COLOR.body,
      width: INNER,
      lineGap: 2,
    };
    const blocks = paragraphs.map((text) => ({
      text,
      height: this.heightOf(text || ' ', style),
    }));
    for (let first = true; blocks.length; first = false) {
      const extra = PAD * 2 + (first ? 20 : 0);
      this.ensure(extra + blocks[0].height);
      const fits: typeof blocks = [];
      let height = 0;
      while (
        blocks.length &&
        (!fits.length ||
          this.y + extra + height + blocks[0].height <= CONTENT_BOTTOM)
      ) {
        height += blocks[0].height;
        fits.push(blocks.shift()!);
      }
      let y = this.card(first ? 'Condiciones' : null, height);
      for (const block of fits) {
        this.text(block.text, LEFT + PAD, y, style);
        y += block.height;
      }
    }
  }

  // ---------- Cierre ----------

  private steps(steps: ProposalBlock[]) {
    if (!steps.length) return;
    const { doc } = this;
    const width = INNER / steps.length;
    const title: TextStyle = {
      font: 'bold',
      size: 8.2,
      width: width - 10,
      align: 'center',
    };
    const text: TextStyle = {
      size: 7.2,
      color: COLOR.mutedText,
      width: width - 10,
      align: 'center',
      lineGap: 1.2,
    };
    const heights = steps.map(
      (s) =>
        this.heightOf(s.title, title) +
        (s.text ? this.heightOf(s.text, text) + 2 : 0),
    );
    const top = this.card('Cómo empezar', 27 + Math.max(...heights));
    const cy = top + 10.5;
    steps.forEach((step, i) => {
      const x = LEFT + PAD + i * width;
      const cx = x + width / 2;
      if (i < steps.length - 1)
        doc.rect(cx + 16, cy - 0.5, width - 32, 1).fill(COLOR.border);
      doc.circle(cx, cy, 10.5).fill(COLOR.brandSoft);
      this.text(String(i + 1), cx - 10, cy - 5.7, {
        font: 'bold',
        size: 9,
        color: COLOR.brand,
        width: 20,
        align: 'center',
      });
      this.text(step.title, x + 5, cy + 16, title);
      if (step.text) this.text(step.text, x + 5, doc.y + 2, text);
    });
  }

  private callToAction() {
    const { organization: org, doc, proposal } = this;
    const whatsapp = whatsappNumber(org.phone);
    const contacts = [
      org.email && { label: 'Correo', value: org.email },
      org.phone && {
        label: whatsapp ? 'WhatsApp' : 'Teléfono',
        value: org.phone,
      },
      org.website && { label: 'Web', value: shortUrl(org.website) },
    ].filter((c) => !!c);
    if (!contacts.length) return;

    const height = 74;
    const width = whatsapp ? 350 : WIDTH - 36;
    this.ensure(height);
    const x = LEFT + 18;
    const top = this.y;
    doc.roundedRect(LEFT, top, WIDTH, height, 12).fill(COLOR.brand);
    const title = proposal?.ctaTitle || '¿Listos para empezar?';
    this.text(title, x, top + 13, {
      font: 'heavy',
      size: this.fit(title, 'heavy', 12, width),
      color: COLOR.white,
      lineBreak: false,
    });
    const text =
      proposal?.ctaText ||
      'Confirme la aceptación de esta propuesta o escríbanos si tiene alguna duda.';
    this.text(text, x, top + 32, {
      size: this.fit(text, 'body', 7.8, width),
      color: COLOR.brandSoft,
      lineBreak: false,
    });

    const size = this.fit(
      contacts.map((c) => `${c.label} ${c.value}`).join('      '),
      'bold',
      7.4,
      width,
    );
    let cx = x;
    for (const { label, value } of contacts) {
      this.text(label, cx, top + 50, {
        size,
        color: COLOR.brandSoft,
        lineBreak: false,
      });
      cx += doc.widthOfString(label) + 3;
      this.text(value, cx, top + 50, {
        font: 'bold',
        size,
        color: COLOR.white,
        lineBreak: false,
      });
      cx += doc.widthOfString(value) + 11;
    }

    if (whatsapp) {
      const button = { x: RIGHT - 136, y: top + 22, width: 118, height: 30 };
      const message = `Hola, quiero confirmar la cotización ${this.quote.number}`;
      doc
        .roundedRect(button.x, button.y, button.width, button.height, 15)
        .fill(COLOR.primary);
      this.text('Aceptar por WhatsApp', button.x, button.y + 9.5, {
        font: 'bold',
        size: 8.2,
        color: COLOR.white,
        width: button.width,
        align: 'center',
      });
      doc.link(
        button.x,
        button.y,
        button.width,
        button.height,
        `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`,
      );
    }
    this.y = top + height + GAP;
  }

  private signatures() {
    const { organization: org } = this;
    const account = this.quote.opportunity?.account;
    const parties = [
      {
        name: account?.name ?? '',
        taxId: account?.taxId,
        fields: ['Nombre', 'Cargo', 'Firma', 'Fecha'],
      },
      {
        name: org.name,
        taxId: org.taxId,
        fields: ['Representante', 'Firma', 'Fecha'],
      },
    ];
    const gap = 28;
    const width = (INNER - gap) / 2;
    const top = this.card('Aceptación de la cotización', 106);
    parties.forEach((party, i) => {
      const x = LEFT + PAD + i * (width + gap);
      this.text(party.name, x, top, {
        font: 'bold',
        size: this.fit(party.name, 'bold', 8.5, width),
        color: COLOR.brand,
        lineBreak: false,
      });
      if (party.taxId)
        this.text(`NIT ${party.taxId}`, x, top + 12, {
          size: 7.2,
          color: COLOR.mutedText,
          lineBreak: false,
        });
      let y = top + 31;
      for (const field of party.fields) {
        this.text(field, x, y, {
          size: 7.4,
          color: COLOR.mutedText,
          lineBreak: false,
        });
        const start = x + this.doc.widthOfString(field) + 6;
        this.doc
          .rect(start, y + 9, x + width - start, 0.75)
          .fill(COLOR.mutedText);
        y += 21;
      }
    });
  }

  private legal() {
    const { validUntil } = this.quote;
    const text = [
      'Valores expresados en pesos colombianos (COP).',
      validUntil && `Cotización válida hasta el ${longDate(validUntil)}.`,
      this.proposal?.disclaimer,
    ]
      .filter(Boolean)
      .join(' ');
    const style: TextStyle = {
      size: 6.6,
      color: COLOR.mutedText,
      width: WIDTH,
      lineGap: 2,
    };
    this.ensure(this.heightOf(text, style));
    this.text(text, LEFT, this.y, style);
  }

  private footers() {
    const { doc, organization: org } = this;
    const { count } = doc.bufferedPageRange();
    const company = [org.name, org.taxId && `NIT ${org.taxId}`, org.city]
      .filter(Boolean)
      .join(' · ');
    const site = org.website ? shortUrl(org.website) : '';
    for (let page = 0; page < count; page++) {
      doc.switchToPage(page);
      this.text(company, LEFT, 814, {
        size: 6.7,
        color: COLOR.mutedText,
        width: 350,
        height: 9,
        ellipsis: true,
      });
      const pages = `${site ? ' · ' : ''}Página ${page + 1} de ${count}`;
      doc.font('body').fontSize(6.7);
      const x = RIGHT - doc.widthOfString(pages);
      this.text(pages, x, 814, {
        size: 6.7,
        color: COLOR.mutedText,
        lineBreak: false,
      });
      if (!site) continue;
      doc.font('bold').fontSize(6.7);
      this.text(site, x - doc.widthOfString(site), 814, {
        font: 'bold',
        size: 6.7,
        color: COLOR.brand,
        lineBreak: false,
      });
    }
  }

  // ---------- Piezas ----------

  private text(
    value: string,
    x: number,
    y: number,
    { font = 'body', size = 8, color = COLOR.text, ...options }: TextStyle,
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
    { font = 'body', size = 8, ...options }: TextStyle,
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
    const measured = this.doc.font(font).fontSize(max).widthOfString(value);
    return measured > width ? (max * width) / measured : max;
  }

  private rule(y: number) {
    this.doc.rect(LEFT, y - 0.4, WIDTH, 0.75).fill(COLOR.border);
  }

  private box(
    x: number,
    y: number,
    width: number,
    height: number,
    fill: string = COLOR.card,
    radius = 12,
  ) {
    this.doc
      .roundedRect(x, y, width, height, radius)
      .lineWidth(0.75)
      .fillAndStroke(fill, COLOR.border);
  }

  private cardTitle(title: string, y: number) {
    this.text(title, LEFT + PAD, y + 11, {
      font: 'bold',
      size: 10,
      lineBreak: false,
    });
  }

  /** Tarjeta blanca como las de la aplicación. Devuelve dónde empieza su contenido. */
  private card(title: string | null, contentHeight: number) {
    const titleHeight = title ? 20 : 0;
    const height = contentHeight + titleHeight + PAD * 2 - 2;
    this.ensure(height);
    const top = this.y;
    this.box(LEFT, top, WIDTH, height);
    if (title) this.cardTitle(title, top);
    this.y = top + height + GAP;
    return top + titleHeight + PAD - 1;
  }

  /** Reparte etiquetas en filas según el ancho disponible. */
  private layoutChips(labels: string[], maxWidth: number) {
    let x = 0;
    let y = 0;
    const chips = labels.map((label) => {
      const width = this.doc.font('bold').fontSize(7).widthOfString(label) + 16;
      if (x && x + width > maxWidth) {
        x = 0;
        y += 21;
      }
      const chip = { label, x, y, width };
      x += width + 5;
      return chip;
    });
    return { chips, height: chips.length ? y + 17 : 0 };
  }

  private chips(
    chips: { label: string; x: number; y: number; width: number }[],
    x: number,
    y: number,
    fill: string,
    color: string,
  ) {
    for (const chip of chips) {
      this.doc
        .roundedRect(x + chip.x, y + chip.y, chip.width, 17, 8.5)
        .fill(fill);
      this.text(chip.label, x + chip.x + 8, y + chip.y + 4.2, {
        font: 'bold',
        size: 7,
        color,
        lineBreak: false,
      });
    }
  }
}

const shortUrl = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
