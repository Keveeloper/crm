import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { html, type Mailable } from '@nestjs/mail';
import {
  brandedLayout,
  inlineLogo,
  senderAddress,
} from '../common/mail/branded-mail.js';
import { longDate, money } from './quote-pdf.theme.js';

export interface QuoteMailData {
  subject: string;
  /** Lo que escribió el vendedor; los saltos de línea se respetan. */
  message: string;
  organization: string;
  /** Logo de la empresa como data URL (PNG o JPEG). */
  logo?: string | null;
  number: string;
  total: number;
  validUntil: string | null;
  seller: { name: string; email: string };
  /** El PDF de la cotización. */
  pdf: Buffer;
}

/**
 * La cotización para el cliente, con el PDF adjunto. Sale a nombre del vendedor y de la
 * empresa, y las respuestas le llegan al vendedor.
 */
@Injectable()
export class QuoteMail implements Mailable<QuoteMailData> {
  private readonly fromAddress: string;

  constructor(config: ConfigService) {
    this.fromAddress = senderAddress(config);
  }

  render(data: QuoteMailData) {
    const { subject, organization, number, seller } = data;
    const logo = inlineLogo(data.logo);
    const paragraphs = data.message
      .trim()
      .split(/\n\s*\n/)
      .map(
        (paragraph) =>
          html`<p
            style="margin:0 0 16px;font-size:15px;line-height:24px;color:#374151"
          >
            ${paragraph.split('\n').map((line, i) => [i > 0 && html`<br />`, line])}
          </p>`,
      );
    const row = (label: string, value: string, strong = false) =>
      html`<tr>
        <td style="padding:6px 0;font-size:13px;line-height:20px;color:#6b7280">
          ${label}
        </td>
        <td
          align="right"
          style="padding:6px 0;font-size:${strong ? '15px' : '13px'};line-height:20px;color:#111827;font-weight:${strong ? '700' : '600'}"
        >
          ${value}
        </td>
      </tr>`;

    return {
      subject,
      from: {
        name: `${seller.name} · ${organization}`,
        address: this.fromAddress,
      },
      replyTo: { name: seller.name, address: seller.email },
      attachments: [
        ...(logo ? [logo.attachment] : []),
        {
          filename: `${number}.pdf`,
          contentType: 'application/pdf',
          content: data.pdf,
        },
      ],
      html: brandedLayout({
        subject,
        organization,
        logo,
        preheader: `Cotización ${number} de ${organization}: el PDF va adjunto.`,
        footer: `${organization} te envió esta cotización desde su CRM. Si respondes este correo, le llega a ${seller.name}.`,
        body: html`${paragraphs}
          <table
            role="presentation"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            border="0"
            style="margin:12px 0 0;background:#f8f9fb;border-radius:10px"
          >
            <tr>
              <td style="padding:14px 18px">
                <table
                  role="presentation"
                  width="100%"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                >
                  ${row('Cotización', number)}
                  ${data.validUntil && row('Válida hasta', longDate(data.validUntil))}
                  ${row('Total', money(data.total), true)}
                </table>
              </td>
            </tr>
          </table>
          <p
            style="margin:12px 0 0;font-size:13px;line-height:20px;color:#6b7280"
          >
            El detalle completo va en el PDF adjunto
            <span style="white-space:nowrap">(${number}.pdf).</span>
          </p>
          <p
            style="margin:28px 0 0;padding-top:20px;border-top:1px solid #eef0f3;font-size:14px;line-height:21px;color:#111827"
          >
            <strong style="font-weight:600">${seller.name}</strong><br />
            <span style="color:#6b7280">${organization}</span><br />
            <a
              href="mailto:${seller.email}"
              style="color:#6b7280;text-decoration:none"
              >${seller.email}</a
            >
          </p>`,
      }),
    };
  }
}
