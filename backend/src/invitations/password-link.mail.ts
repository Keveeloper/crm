import { Injectable } from '@nestjs/common';
import { html, type Mailable } from '@nestjs/mail';
import type { PasswordLinkPurpose } from './password-link.entity.js';

export interface PasswordLinkMailData {
  purpose: PasswordLinkPurpose;
  name: string;
  organization: string;
  url: string;
  hours: number;
}

/** Correo con el enlace para crear la contraseña (invitación o restablecimiento). */
@Injectable()
export class PasswordLinkMail implements Mailable<PasswordLinkMailData> {
  render({ purpose, name, organization, url, hours }: PasswordLinkMailData) {
    const invite = purpose === 'invite';
    const subject = invite
      ? `Te invitaron al CRM de ${organization}`
      : `Restablece tu contraseña del CRM de ${organization}`;
    const intro = invite
      ? html`<p>
          Te crearon un usuario en el CRM de <strong>${organization}</strong>.
          Para entrar, crea tu contraseña:
        </p>`
      : html`<p>
          Un administrador del CRM de
          <strong>${organization}</strong> restableció tu contraseña. Crea una
          nueva para volver a entrar:
        </p>`;
    const vence =
      hours >= 24
        ? `${hours / 24} día${hours === 24 ? '' : 's'}`
        : `${hours} horas`;
    return {
      subject,
      html: html`<div
        style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2937;max-width:520px"
      >
        <p>Hola, ${name}:</p>
        ${intro}
        <p style="margin:28px 0">
          <a
            href="${url}"
            style="background:#16803c;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;display:inline-block"
            >Crear mi contraseña</a
          >
        </p>
        <p style="font-size:13px;color:#6b7280">
          Si el botón no funciona, copia este enlace en tu navegador:<br /><a
            href="${url}"
            style="color:#16803c;word-break:break-all"
            >${url}</a
          >
        </p>
        <p style="font-size:13px;color:#6b7280">
          El enlace sirve una sola vez y vence en ${vence}. Si no esperabas este
          correo, puedes ignorarlo.
        </p>
      </div>`,
    };
  }
}
