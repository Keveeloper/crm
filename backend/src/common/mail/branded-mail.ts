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

/** Caja donde cabe el logo, en píxeles. */
const LOGO_BOX = { width: 200, height: 40 };

/** Ancho y alto en píxeles de un PNG o un JPEG, leídos de su encabezado. */
export function imageSize(
  file: Buffer,
): { width: number; height: number } | null {
  // PNG: el bloque IHDR va justo después de la firma.
  if (file.length >= 24 && file.readUInt32BE(0) === 0x89504e47)
    return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
  // JPEG: se recorren los segmentos hasta el que trae las medidas (SOF).
  if (file.length < 4 || file.readUInt16BE(0) !== 0xffd8) return null;
  let at = 2;
  while (at + 9 < file.length) {
    if (file[at] !== 0xff) return null;
    const marker = file[at + 1];
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    )
      return {
        height: file.readUInt16BE(at + 5),
        width: file.readUInt16BE(at + 7),
      };
    at += 2 + file.readUInt16BE(at + 2);
  }
  return null;
}

export interface InlineLogo {
  attachment: MailAttachmentInput;
  /** Medidas con que se muestra: cabe en la caja sin deformarse. */
  width: number;
  height: number;
}

/**
 * El logo va como imagen adjunta en línea (cid): Gmail y Outlook bloquean las imágenes en
 * data URL. Sus medidas van fijas en el HTML, calculadas con su proporción real: así ningún
 * cliente de correo lo estira ni lo aplasta.
 */
export function inlineLogo(logo?: string | null): InlineLogo | null {
  const match = logo?.match(/^data:(image\/(png|jpeg));base64,(.+)$/);
  if (!match) return null;
  const content = Buffer.from(match[3], 'base64');
  const size = imageSize(content);
  if (!size?.width || !size.height) return null;
  const scale = Math.min(
    LOGO_BOX.width / size.width,
    LOGO_BOX.height / size.height,
    1,
  );
  return {
    attachment: {
      cid: 'logo',
      filename: match[2] === 'png' ? 'logo.png' : 'logo.jpg',
      contentType: match[1],
      content,
    },
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

export interface BrandedMail {
  subject: string;
  /** Frase que la bandeja de entrada muestra junto al asunto. */
  preheader: string;
  organization: string;
  /** El logo adjunto (cid:logo); sin él va el nombre de la empresa. */
  logo: InlineLogo | null;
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
  const { subject, preheader, organization, logo, body, footer } = mail;
  const brand = logo
    ? html`<img
        src="cid:logo"
        alt="${organization}"
        width="${logo.width}"
        height="${logo.height}"
        style="display:block;width:${logo.width}px;height:${logo.height}px;max-width:100%;border:0;outline:none"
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
