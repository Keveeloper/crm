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

const LEFT = 45;
const WIDTH = 505;
const RIGHT = LEFT + WIDTH;
const CONTENT_TOP = 111;
const CONTENT_BOTTOM = 785;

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

/** Genera el PDF de la cotización con la marca de la empresa y la propuesta del producto. */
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

  private header() {
    const { doc } = this;
    const page = doc.page.width;
    doc.rect(0, 0, page * 0.594, 4.5).fill(COLOR.blue);
    doc.rect(page * 0.594, 0, page * 0.24, 4.5).fill(COLOR.sky);
    doc.rect(page * 0.833, 0, page * 0.167, 4.5).fill(COLOR.greenBar);

    if (!this.logo())
      this.text(this.organization.name, LEFT, 43, {
        font: 'title',
        size: 15,
        color: COLOR.text,
        width: 260,
        height: 40,
        ellipsis: true,
      });
    this.text('COTIZACIÓN', RIGHT - 220, 36, {
      font: 'titleBold',
      size: 17,
      color: COLOR.blue,
      width: 220,
      align: 'right',
      characterSpacing: 2,
    });
    this.text(`N.º ${this.quote.number}`, RIGHT - 220, 57.5, {
      font: 'medium',
      size: 8.5,
      color: COLOR.body,
      width: 220,
      align: 'right',
    });
    this.rule(89.5);
  }

  /** Si la imagen está dañada, sale el nombre de la empresa. */
  private logo(): boolean {
    const { logo } = this.organization;
    if (!logo) return false;
    try {
      this.doc.image(Buffer.from(logo.split(',')[1], 'base64'), LEFT, 40, {
        fit: [130, 27],
        valign: 'center',
      });
      return true;
    } catch {
      return false;
    }
  }

  /** Para quién es, fecha, vigencia y moneda. */
  private summary() {
    const { quote } = this;
    const { account, contact } = quote.opportunity ?? {};
    const cells = [
      { label: 'PREPARADA PARA', x: 0, width: 145 },
      { label: 'FECHA', x: 145, width: 126, value: longDate(quote.createdAt) },
      {
        label: 'VÁLIDA HASTA',
        x: 271,
        width: 144,
        value: quote.validUntil ? longDate(quote.validUntil) : '—',
      },
      { label: 'MONEDA', x: 415, width: 90, value: 'Pesos (COP)' },
    ];
    const name: TextStyle = {
      font: 'title',
      size: 9.5,
      color: COLOR.blue,
      width: 125,
    };
    const detail: TextStyle = {
      size: 7,
      color: COLOR.muted,
      width: 125,
      height: 18,
      ellipsis: true,
    };
    const details = [
      account?.taxId && `NIT ${account.taxId}`,
      contact?.email ?? contact?.name,
    ].filter((line) => !!line) as string[];
    const height = Math.max(
      48,
      21 +
        this.heightOf(account?.name ?? '', name) +
        details.reduce((sum, line) => sum + this.heightOf(line, detail), 0) +
        8,
    );

    const top = this.y - 4;
    this.doc.roundedRect(LEFT, top, WIDTH, height, 8).fill(COLOR.panel);
    for (const cell of cells) {
      const x = LEFT + cell.x;
      if (cell.x) this.doc.rect(x - 0.5, top, 1, height).fill(COLOR.border);
      this.label(cell.label, x + 11, top + 8, { width: cell.width - 14 });
      if (cell.value)
        this.text(cell.value, x + 11, top + 17, {
          font: 'medium',
          size: 8.5,
          color: COLOR.text,
          width: cell.width - 14,
        });
    }
    this.text(account?.name ?? '', LEFT + 11, top + 17, name);
    for (const line of details)
      this.text(line, LEFT + 11, this.doc.y + 1, detail);
    this.y = top + height + 17;
  }

  // ---------- Propuesta del producto ----------

  private hero(p: QuoteProposal) {
    const { doc } = this;
    const item = this.quote.items?.find((i) => i.position === p.position);
    const x = LEFT + 17;
    const width = item ? 300 : WIDTH - 34;
    const title: TextStyle = { font: 'title', size: 17, width, lineGap: 1 };
    const intro: TextStyle = {
      size: 8,
      color: COLOR.heroText,
      width: Math.min(width, 265),
      lineGap: 2,
    };
    const kickerHeight = p.kicker ? 14 : 0;
    const titleHeight = this.heightOf(
      [p.title, p.highlight].filter(Boolean).join(' '),
      title,
    );
    const introHeight = p.intro ? this.heightOf(p.intro, intro) + 8 : 0;
    const tags = this.layoutChips(p.tags ?? [], width, 14);
    const tagsHeight = tags.height ? tags.height + 9 : 0;
    const inner = kickerHeight + titleHeight + introHeight + tagsHeight;
    const height = Math.max(item ? 130 : 0, inner + 36);
    const top = this.y;

    // Fondo con una figura suave, recortada al recuadro.
    doc.save();
    doc.roundedRect(LEFT, top, WIDTH, height, 10).clip();
    doc.rect(LEFT, top, WIDTH, height).fill(COLOR.navy);
    doc.rotate(18, { origin: [LEFT + 320, top + 20] });
    doc
      .roundedRect(LEFT + 262, top - 45, 116, 116, 16)
      .fillOpacity(0.1)
      .fill(COLOR.sky);
    doc.restore();

    let y = top + (height - inner) / 2;
    if (p.kicker)
      this.label(p.kicker.toUpperCase(), x, y, { color: COLOR.sky, width });
    y += kickerHeight;
    this.text(p.title + (p.highlight ? ' ' : ''), x, y, {
      ...title,
      color: COLOR.white,
      continued: !!p.highlight,
    });
    if (p.highlight) doc.fillColor(COLOR.mint).text(p.highlight);
    y += titleHeight;
    if (p.intro) this.text(p.intro, x, y + 6, intro);
    y += introHeight + 9;
    for (const chip of tags.chips) {
      doc
        .roundedRect(x + chip.x, y + chip.y, chip.width, 16, 8)
        .fillOpacity(0.12)
        .fill(COLOR.white)
        .fillOpacity(1);
      doc.circle(x + chip.x + 9.5, y + chip.y + 8, 2.3).fill(COLOR.mint);
      this.text(chip.label, x + chip.x + 16, y + chip.y + 3.7, {
        font: 'bold',
        size: 7,
        color: COLOR.white,
        lineBreak: false,
      });
    }

    if (item) this.priceCard(item, p.priceNote, top, height);
    this.y = top + height + 22;
  }

  private priceCard(
    item: QuoteItem,
    note: string | null | undefined,
    top: number,
    height: number,
  ) {
    const x = RIGHT - 158;
    const width = 152;
    const price = money(lineTotals(item).net);
    const centered = { width, align: 'center' } as const;
    const content = note ? 72 : 48;
    let y = top + (height - content) / 2;
    this.doc.roundedRect(x, top + 6, width, height - 12, 8).fill(COLOR.white);
    this.label(PRICE_LABEL[item.billingPeriod].toUpperCase(), x, y, centered);
    y += 10;
    this.text(price, x, y, {
      ...centered,
      font: 'titleBold',
      size: this.fit(price, 'titleBold', 24, width - 20),
      color: COLOR.green,
    });
    y += 27;
    this.text(
      PRICE_UNIT[item.billingPeriod] + (item.taxRate ? ' + IVA' : ''),
      x,
      y,
      { ...centered, size: 8, color: COLOR.body },
    );
    if (!note) return;
    y += 17;
    this.doc.roundedRect(x + 10, y, width - 20, 18, 5).fill(COLOR.greenSoft);
    this.text(note, x + 10, y + 5, {
      font: 'bold',
      size: this.fit(note, 'bold', 7.5, width - 30),
      color: COLOR.green,
      width: width - 20,
      align: 'center',
    });
  }

  private modules(modules: ProposalBlock[]) {
    if (!modules.length) return;
    const gap = 6.5;
    const width = (WIDTH - gap * 2) / 3;
    const title: TextStyle = {
      font: 'title',
      size: 8.5,
      color: COLOR.blue,
      width: width - 20,
    };
    const text: TextStyle = {
      size: 7.4,
      color: COLOR.body,
      width: width - 20,
      lineGap: 1.6,
    };
    const heightOf = (m: ProposalBlock) =>
      this.heightOf(m.title, title) +
      (m.text ? this.heightOf(m.text, text) + 3 : 0) +
      19;
    const rows: ProposalBlock[][] = [];
    for (let i = 0; i < modules.length; i += 3)
      rows.push(modules.slice(i, i + 3));

    this.sectionTitle(
      'Módulos y funcionalidades incluidas',
      Math.max(...rows[0].map(heightOf)),
    );
    for (const row of rows) {
      const height = Math.max(...row.map(heightOf));
      this.ensure(height);
      row.forEach((m, i) => {
        const x = LEFT + i * (width + gap);
        this.doc
          .roundedRect(x, this.y, width, height, 7)
          .lineWidth(0.75)
          .stroke(COLOR.border);
        this.text(m.title, x + 10, this.y + 9, title);
        if (m.text) this.text(m.text, x + 10, this.doc.y + 3, text);
      });
      this.y += height + gap;
    }
    this.y += 15;
  }

  private benefits(benefits: string[]) {
    if (!benefits.length) return;
    const width = WIDTH / 2 - 8;
    const text: TextStyle = {
      size: 7.7,
      color: COLOR.text,
      width: width - 22,
      lineGap: 2,
    };
    this.sectionTitle('Lo que gana su operación', 30);
    for (let i = 0; i < benefits.length; i += 2) {
      const row = benefits.slice(i, i + 2);
      const height = Math.max(
        16,
        ...row.map((b) => this.heightOf(b, text) + 2),
      );
      this.ensure(height);
      row.forEach((benefit, column) => {
        const x = LEFT + column * (width + 10);
        this.doc.circle(x + 6.5, this.y + 6.5, 6.5).fill(COLOR.greenSoft);
        this.doc
          .moveTo(x + 4, this.y + 6.7)
          .lineTo(x + 5.8, this.y + 8.5)
          .lineTo(x + 9.2, this.y + 4.8)
          .lineWidth(1.2)
          .lineCap('round')
          .stroke(COLOR.green);
        this.text(benefit, x + 19, this.y + 1.5, text);
      });
      this.y += height + 4;
    }
    this.y += 5;
  }

  private extras({ extras = [], extrasNote, highlight }: QuoteProposal) {
    if (!extras.length) return;
    const { doc } = this;
    const chips = this.layoutChips(extras, WIDTH - 24, 16);
    const note: TextStyle = {
      size: 7.2,
      color: COLOR.body,
      width: WIDTH - 24,
      lineGap: 1.5,
    };
    const noteHeight = extrasNote ? this.heightOf(extrasNote, note) + 7 : 0;
    const height = 28 + chips.height + noteHeight + 10;
    this.ensure(height);
    const x = LEFT + 12;
    doc
      .roundedRect(LEFT, this.y, WIDTH, height, 8)
      .lineWidth(0.75)
      .dash(2.5, { space: 2 })
      .fillAndStroke(COLOR.panel, COLOR.border)
      .undash();
    this.text(
      `Funcionalidades adicionales no incluidas${highlight ? ` en el plan ${highlight}` : ''}`,
      x,
      this.y + 10,
      { font: 'title', size: 8.5, color: COLOR.text, width: WIDTH - 24 },
    );
    const top = this.y + 28;
    for (const chip of chips.chips) {
      doc
        .roundedRect(x + chip.x, top + chip.y, chip.width, 16, 8)
        .lineWidth(0.75)
        .fillAndStroke(COLOR.white, COLOR.border);
      const cx = x + chip.x + 10.5;
      const cy = top + chip.y + 8;
      doc
        .moveTo(cx - 2.5, cy)
        .lineTo(cx + 2.5, cy)
        .moveTo(cx, cy - 2.5)
        .lineTo(cx, cy + 2.5)
        .lineWidth(1.1)
        .stroke(COLOR.blue);
      this.text(chip.label, x + chip.x + 18, top + chip.y + 3.7, {
        font: 'medium',
        size: 7,
        color: COLOR.body,
        lineBreak: false,
      });
    }
    if (extrasNote) this.text(extrasNote, x, top + chips.height + 7, note);
    this.y += height + 20;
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

    const row = (
      cells: { text: string; style?: TextStyle }[],
      fill: string,
      detail?: string | null,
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
        width: widths[i] - (i === 0 ? 18 : 8),
      });
      const detailStyle: TextStyle = {
        size: 7,
        color: COLOR.body,
        width: nameWidth - 18,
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
        this.newPage();
        header();
      }
      this.doc.rect(LEFT, this.y, WIDTH, height).fill(fill);
      let x = LEFT;
      cells.forEach((cell, i) => {
        const offset = detail ? 8 : (height - heights[i]) / 2 + 0.5;
        this.text(cell.text, x + (i === 0 ? 10 : 4), this.y + offset, style(i));
        if (i === 0 && detail)
          this.text(detail, x + 10, this.doc.y + 1, detailStyle);
        x += widths[i];
      });
      this.y += height;
      this.doc.rect(LEFT, this.y - 0.5, WIDTH, 1).fill(COLOR.border);
    };

    const header = () => {
      const { doc } = this;
      doc.save();
      // Esquinas redondeadas solo arriba.
      doc.rect(LEFT, this.y, WIDTH, 23).clip();
      doc.roundedRect(LEFT, this.y, WIDTH, 40, 8).fill(COLOR.blue);
      doc.restore();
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
        this.text(label, x + (i === 0 ? 10 : 4), this.y + 7.5, {
          font: 'title',
          size: 7.5,
          color: COLOR.white,
          lineBreak: false,
        });
        x += widths[i];
      });
      this.y += 23;
    };

    this.sectionTitle('Inversión y condiciones comerciales', 70);
    header();
    items.forEach((item, i) => {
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
            style: { font: 'bold', color: net ? COLOR.green : COLOR.text },
          },
          { text: item.condition || CONDITION[item.billingPeriod] },
        ],
        i % 2 ? COLOR.panel : COLOR.white,
        item.description,
      );
    });

    const { subtotal, discount, tax, total } = this.quote;
    const blanks = optional.map(() => ({ text: '' }));
    const sum = (label: string, value: string, strong = false, note = '') => {
      const style: TextStyle = strong
        ? { font: 'bold', color: COLOR.blueDark }
        : { color: COLOR.body };
      row(
        [{ text: label }, ...blanks, { text: value }, { text: note }].map(
          (c) => ({ ...c, style }),
        ),
        strong ? COLOR.blueSoft : COLOR.white,
      );
    };
    // Que el total no quede solo en otra página sin su desglose.
    const breakdown =
      Number(hasDiscount || hasTax) + Number(hasDiscount) + Number(hasTax) + 1;
    if (this.y + breakdown * 30 > CONTENT_BOTTOM) {
      this.newPage();
      header();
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
    this.y += this.quote.notes?.trim() ? 7 : 22;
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

  /** Notas de la cotización, párrafo a párrafo para que puedan seguir en otra página. */
  private notes() {
    const paragraphs = this.quote.notes?.trim().split(/\r?\n/) ?? [];
    if (!paragraphs.length) return;
    const style: TextStyle = {
      size: 7.2,
      color: COLOR.body,
      width: WIDTH - 24,
      lineGap: 2.2,
    };
    const strip = (height: number) => {
      this.doc.rect(LEFT, this.y, WIDTH, height + 0.3).fill(COLOR.panel);
      this.doc.rect(LEFT, this.y, 2, height + 0.3).fill(COLOR.blue);
      this.y += height;
    };
    this.ensure(40);
    strip(8);
    for (const paragraph of paragraphs) {
      const height = this.heightOf(paragraph || ' ', style);
      this.ensure(height + 8);
      const top = this.y;
      strip(height);
      this.text(paragraph, LEFT + 12, top, style);
    }
    strip(6);
    this.y += 22;
  }

  // ---------- Cierre ----------

  private steps(steps: ProposalBlock[]) {
    if (!steps.length) return;
    const { doc } = this;
    const width = WIDTH / steps.length;
    const title: TextStyle = {
      font: 'title',
      size: 8.5,
      color: COLOR.text,
      width: width - 8,
      align: 'center',
    };
    const text: TextStyle = {
      size: 7.2,
      color: COLOR.body,
      width: width - 8,
      align: 'center',
      lineGap: 1.2,
    };
    const height =
      29 +
      Math.max(
        ...steps.map(
          (s) =>
            this.heightOf(s.title, title) +
            (s.text ? this.heightOf(s.text, text) + 3 : 0),
        ),
      );
    this.sectionTitle('Cómo empezar', height);
    const cy = this.y + 10;
    steps.forEach((step, i) => {
      const x = LEFT + i * width;
      const cx = x + width / 2;
      const last = i === steps.length - 1;
      if (!last)
        doc.rect(cx + 14.5, cy - 0.8, width - 29, 1.6).fill(COLOR.blueSoft);
      doc.circle(cx, cy, 11.5).fill(last ? COLOR.green : COLOR.blue);
      this.text(String(i + 1), cx - 10, cy - 5.2, {
        font: 'title',
        size: 9.5,
        color: COLOR.white,
        width: 20,
        align: 'center',
      });
      this.text(step.title, x + 4, cy + 18, title);
      if (step.text) this.text(step.text, x + 4, doc.y + 3, text);
    });
    this.y += height + 24;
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

    const height = 77;
    const width = whatsapp ? 340 : WIDTH - 34;
    this.ensure(height);
    const x = LEFT + 17;
    const top = this.y;
    doc.roundedRect(LEFT, top, WIDTH, height, 10).fill(COLOR.navy);
    const title = proposal?.ctaTitle || '¿Listos para empezar?';
    this.text(title, x, top + 15, {
      font: 'title',
      size: this.fit(title, 'title', 12.5, width),
      color: COLOR.white,
      lineBreak: false,
    });
    const text =
      proposal?.ctaText ||
      'Confirme la aceptación de esta propuesta o escríbanos si tiene alguna duda.';
    this.text(text, x, top + 35, {
      size: this.fit(text, 'body', 7.8, width),
      color: COLOR.heroText,
      lineBreak: false,
    });

    const size = this.fit(
      contacts.map((c) => `${c.label} ${c.value}`).join('      '),
      'medium',
      7.4,
      width,
    );
    let cx = x;
    for (const { label, value } of contacts) {
      this.text(label, cx, top + 53, {
        font: 'bold',
        size,
        color: COLOR.sky,
        lineBreak: false,
      });
      cx += doc.widthOfString(label) + 3;
      this.text(value, cx, top + 53, {
        font: 'medium',
        size,
        color: COLOR.white,
        lineBreak: false,
      });
      cx += doc.widthOfString(value) + 11;
    }

    if (whatsapp) {
      const bx = RIGHT - 129;
      const message = `Hola, quiero confirmar la cotización ${this.quote.number}`;
      doc.roundedRect(bx, top + 25, 112, 27, 7).fill(COLOR.green);
      this.text('Aceptar por WhatsApp', bx, top + 33.5, {
        font: 'bold',
        size: 8.2,
        color: COLOR.white,
        width: 112,
        align: 'center',
      });
      doc.link(
        bx,
        top + 25,
        112,
        27,
        `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`,
      );
    }
    this.y = top + height + 22;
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
    const width = (WIDTH - 8) / 2;
    const height = parties.some((p) => p.taxId && p.fields.length === 4)
      ? 124
      : 111;
    this.sectionTitle('Aceptación de la cotización', height);
    parties.forEach((party, i) => {
      const x = LEFT + i * (width + 8);
      const inner = width - 23;
      this.doc
        .roundedRect(x, this.y, width, height, 7)
        .lineWidth(0.75)
        .stroke(COLOR.border);
      const name = party.name.toUpperCase();
      this.text(name, x + 11.5, this.y + 11, {
        font: 'title',
        size: this.fit(name, 'title', 8, inner - name.length),
        color: COLOR.blue,
        characterSpacing: 0.7,
        lineBreak: false,
      });
      let y = this.y + 31;
      if (party.taxId) {
        this.text(`NIT ${party.taxId}`, x + 11.5, y - 6.5, {
          size: 7.2,
          color: COLOR.body,
          lineBreak: false,
        });
        y += 13;
      }
      for (const field of party.fields) {
        this.text(field, x + 11.5, y, {
          size: 7.4,
          color: COLOR.body,
          lineBreak: false,
        });
        const start = x + 11.5 + this.doc.widthOfString(field) + 6;
        this.doc
          .rect(start, y + 8.5, x + width - 11.5 - start, 0.9)
          .fill(COLOR.muted);
        y += 20.5;
      }
    });
    this.y += height + 17;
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
      color: COLOR.muted,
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
      this.rule(802);
      this.text(company, LEFT, 808.5, {
        size: 6.7,
        color: COLOR.muted,
        width: 350,
        height: 9,
        ellipsis: true,
      });
      const pages = `${site ? ' · ' : ''}Página ${page + 1} de ${count}`;
      doc.font('body').fontSize(6.7);
      const x = RIGHT - doc.widthOfString(pages);
      this.text(pages, x, 808.5, {
        size: 6.7,
        color: COLOR.muted,
        lineBreak: false,
      });
      if (!site) continue;
      doc.font('bold').fontSize(6.7);
      this.text(site, x - doc.widthOfString(site), 808.5, {
        font: 'bold',
        size: 6.7,
        color: COLOR.blue,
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

  private label(value: string, x: number, y: number, options: TextStyle = {}) {
    this.text(value, x, y, {
      font: 'medium',
      size: 6.4,
      color: COLOR.muted,
      characterSpacing: 0.9,
      ...options,
    });
  }

  private rule(y: number) {
    this.doc.rect(LEFT, y - 0.5, WIDTH, 1).fill(COLOR.border);
  }

  /** Título de sección; `next` es el alto que debe caber justo debajo. */
  private sectionTitle(title: string, next: number) {
    this.ensure(21 + next);
    this.doc.roundedRect(LEFT, this.y, 3, 10.5, 1.2).fill(COLOR.greenBar);
    this.text(title, LEFT + 9.5, this.y - 0.3, {
      font: 'title',
      size: 10,
      color: COLOR.text,
      lineBreak: false,
    });
    this.y += 20.5;
  }

  /** Reparte etiquetas en filas según el ancho disponible. */
  private layoutChips(labels: string[], maxWidth: number, icon: number) {
    let x = 0;
    let y = 0;
    const chips = labels.map((label) => {
      const width =
        this.doc.font('bold').fontSize(7).widthOfString(label) + icon + 11;
      if (x && x + width > maxWidth) {
        x = 0;
        y += 20;
      }
      const chip = { label, x, y, width };
      x += width + 5;
      return chip;
    });
    return { chips, height: chips.length ? y + 16 : 0 };
  }
}

const shortUrl = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
