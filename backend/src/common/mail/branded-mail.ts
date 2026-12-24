import type { ConfigService } from '@nestjs/config';
import { html, type MailAttachmentInput, type SafeHtml } from '@nestjs/mail';

const DEFAULT_FROM = 'no-responder@notificaciones.debugploy.com';

/** Dirección desde la que salen los correos (MAIL_FROM); el nombre lo pone cada correo. */
export function senderAddress(config: ConfigService) {
  const from = config.get<string>('MAIL_FROM') ?? '';
  return from.match(/<([^>]+)>/)?.[1] ?? (from || DEFAULT_FROM);
}

/** En producción sin RESEND_API_KEY no se envía nada: el correo solo quedaría en los logs. */
export function canSendMail(config: ConfigService) {
  const appUrl = config.get<string>('APP_URL') || '';
  return (
    !!config.get<string>('RESEND_API_KEY') || !appUrl.startsWith('https://')
  );
}

/** El logo va como imagen adjunta en línea (cid): Gmail y Outlook bloquean las imágenes en data URL. */
export function inlineLogo(logo?: string | null): MailAttachmentInput | null {
  const match = logo?.match(/^data:(image\/(png|jpeg));base64,(.+)$/);
  if (!match) return null;
  return {
    cid: 'logo',
    filename: match[2] === 'png' ? 'logo.png' : 'logo.jpg',
    contentType: match[1],
    content: Buffer.from(match[3], 'base64'),
  };
}

export interface BrandedMail {
  subject: string;
  /** Frase que la bandeja de entrada muestra junto al asunto. */
  preheader: string;
  organization: string;
  /** Si el correo lleva el logo adjunto (cid:logo); si no, va el nombre de la empresa. */
  hasLogo: boolean;
  /** Contenido de la tarjeta, debajo del logo. */
  body: SafeHtml;
  /** Texto pequeño debajo de la tarjeta. */
  footer: SafeHtml | string;
}

/**
 * Diseño común de los correos: tarjeta blanca con la marca de la empresa sobre fondo gris.
 * Tablas y estilos en línea, que es lo que respetan Gmail, Outlook y Apple Mail.
 */
export function brandedLayout(mail: BrandedMail): SafeHtml {
  const { subject, preheader, organization, hasLogo, body, footer } = mail;
  const brand = hasLogo
    ? html`<img
        src="cid:logo"
        alt="${organization}"
        height="40"
        style="display:block;height:40px;width:auto;max-width:200px;border:0;outline:none"
      />`
    : html`<span
        style="font-size:18px;font-weight:700;color:#111827;letter-spacing:-0.2px"
        >${organization}</span
      >`;

  return html`<!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <title>${subject}</title>
        <style>
          @media (max-width: 480px) {
            .card {
              padding: 28px 22px 26px !important;
            }
            .outer {
              padding: 20px 12px !important;
            }
            h1 {
              font-size: 21px !important;
              line-height: 28px !important;
            }
          }
        </style>
      </head>
      <body
        style="margin:0;padding:0;background:#f4f5f7;-webkit-font-smoothing:antialiased"
      >
        <div
          style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent"
        >
          ${preheader}
        </div>
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          border="0"
          style="background:#f4f5f7"
        >
          <tr>
            <td class="outer" align="center" style="padding:40px 16px">
              <table
                role="presentation"
                width="100%"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="max-width:560px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
              >
                <tr>
                  <td
                    class="card"
                    style="background:#ffffff;border:1px solid #e6e8ec;border-radius:16px;padding:36px 40px 36px"
                  >
                    <div style="margin:0 0 32px">${brand}</div>
                    ${body}
                  </td>
                </tr>
                <tr>
                  <td
                    style="padding:24px 4px 0;font-size:12px;line-height:18px;color:#9ca3af"
                  >
                    ${footer}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>`;
}
