import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { html, type Mailable, type MailAttachmentInput } from '@nestjs/mail';
import type { PasswordLinkPurpose } from './password-link.entity.js';

export interface PasswordLinkMailData {
  purpose: PasswordLinkPurpose;
  name: string;
  email: string;
  organization: string;
  /** Logo de la empresa como data URL (PNG o JPEG), tal como se guarda en el CRM. */
  logo?: string | null;
  url: string;
  hours: number;
}

const DEFAULT_FROM = 'no-responder@notificaciones.debugploy.com';

/** El logo va como imagen adjunta en línea (cid): Gmail y Outlook bloquean las imágenes en data URL. */
function inlineLogo(logo?: string | null): MailAttachmentInput | null {
  const match = logo?.match(/^data:(image\/(png|jpeg));base64,(.+)$/);
  if (!match) return null;
  return {
    cid: 'logo',
    filename: match[2] === 'png' ? 'logo.png' : 'logo.jpg',
    contentType: match[1],
    content: Buffer.from(match[3], 'base64'),
  };
}

/**
 * Correo con el enlace para crear la contraseña (invitación o restablecimiento).
 * Diseño sobrio con la marca de la empresa: tablas y estilos en línea, que es lo que
 * respetan Gmail, Outlook y Apple Mail.
 */
@Injectable()
export class PasswordLinkMail implements Mailable<PasswordLinkMailData> {
  private readonly fromAddress: string;

  constructor(config: ConfigService) {
    const from = config.get<string>('MAIL_FROM') ?? '';
    this.fromAddress = from.match(/<([^>]+)>/)?.[1] ?? (from || DEFAULT_FROM);
  }

  render(data: PasswordLinkMailData) {
    const { purpose, name, email, organization, url, hours } = data;
    const invite = purpose === 'invite';
    const firstName = name.trim().split(/\s+/)[0];
    const logo = inlineLogo(data.logo);
    const expires =
      hours > 24 && hours % 24 === 0 ? `${hours / 24} días` : `${hours} horas`;

    const subject = invite
      ? `${firstName}, te damos la bienvenida a ${organization}`
      : `Crea una nueva contraseña para ${organization}`;
    const preheader = invite
      ? `Tu acceso al CRM de ${organization} está listo. Solo falta crear tu contraseña.`
      : `Tu administrador restableció tu contraseña. El enlace vence en ${expires}.`;
    const title = invite
      ? `Te damos la bienvenida, ${firstName}`
      : 'Crea una nueva contraseña';
    const lead = invite
      ? html`<strong style="color:#111827">${organization}</strong> te dio
          acceso a su CRM, el lugar donde el equipo sigue clientes,
          oportunidades y cotizaciones. Solo falta un paso: crear tu contraseña.`
      : html`Un administrador de
          <strong style="color:#111827">${organization}</strong> restableció tu
          contraseña. Crea una nueva para volver a entrar; la anterior ya no
          funciona.`;
    const brand = logo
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

    return {
      subject,
      from: { name: organization, address: this.fromAddress },
      attachments: logo ? [logo] : [],
      html: html`<!DOCTYPE html>
        <html lang="es">
          <head>
            <meta charset="utf-8" />
            <meta
              name="viewport"
              content="width=device-width, initial-scale=1"
            />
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
                        <h1
                          style="margin:0 0 16px;font-size:24px;line-height:32px;font-weight:700;color:#111827;letter-spacing:-0.3px"
                        >
                          ${title}
                        </h1>
                        <p
                          style="margin:0 0 28px;font-size:15px;line-height:24px;color:#4b5563"
                        >
                          ${lead}
                        </p>
                        <table
                          role="presentation"
                          cellpadding="0"
                          cellspacing="0"
                          border="0"
                          style="margin:0 0 28px"
                        >
                          <tr>
                            <td style="border-radius:10px;background:#111827">
                              <a
                                href="${url}"
                                style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px"
                                >${invite ? 'Crear mi contraseña' : 'Crear nueva contraseña'}</a
                              >
                            </td>
                          </tr>
                        </table>
                        <table
                          role="presentation"
                          width="100%"
                          cellpadding="0"
                          cellspacing="0"
                          border="0"
                          style="background:#f8f9fb;border-radius:10px"
                        >
                          <tr>
                            <td
                              style="padding:14px 16px;font-size:13px;line-height:20px;color:#6b7280"
                            >
                              Ingresarás con
                              <strong style="color:#111827;font-weight:600"
                                >${email}</strong
                              ><br />
                              El enlace sirve una sola vez y vence en
                              ${expires}.
                            </td>
                          </tr>
                        </table>
                        <p
                          style="margin:28px 0 0;padding-top:20px;border-top:1px solid #eef0f3;font-size:12px;line-height:18px;color:#9ca3af"
                        >
                          ¿El botón no funciona? Copia este enlace en tu
                          navegador:<br />
                          <a
                            href="${url}"
                            style="color:#6b7280;text-decoration:underline;word-break:break-all"
                            >${url}</a
                          >
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td
                        style="padding:24px 4px 0;font-size:12px;line-height:18px;color:#9ca3af"
                      >
                        Recibes este correo porque ${organization}
                        ${invite ? 'te creó un usuario' : 'restableció tu contraseña'}
                        en su CRM. Si no lo esperabas, puedes ignorar este
                        mensaje.
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>`,
    };
  }
}
