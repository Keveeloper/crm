import { describe, expect, it } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { QuoteMail, type QuoteMailData } from './quote.mail.js';

/** Encabezado de un PNG de 600 × 104: basta para leer sus medidas. */
function pngLogo(width: number, height: number) {
  const file = Buffer.alloc(33);
  file.writeUInt32BE(0x89504e47, 0);
  file.writeUInt32BE(width, 16);
  file.writeUInt32BE(height, 20);
  return `data:image/png;base64,${file.toString('base64')}`;
}

const data: QuoteMailData = {
  subject: 'Cotización COT-0001 · ACME',
  message: 'Hola Ana,\n\nVa la propuesta.\nSaludos <script>x</script>',
  organization: 'ACME',
  logo: null,
  number: 'COT-0001',
  total: 1500000,
  validUntil: '2027-01-31',
  seller: { name: 'Luis Pérez', email: 'luis@acme.co' },
  pdf: Buffer.from('%PDF'),
};

describe('QuoteMail', () => {
  const mail = new QuoteMail(new ConfigService({}));

  it('adjunta el PDF y las respuestas van al vendedor', () => {
    const out = mail.render(data);
    expect(out.attachments).toEqual([
      expect.objectContaining({
        filename: 'COT-0001.pdf',
        contentType: 'application/pdf',
      }),
    ]);
    expect(out.replyTo).toEqual({
      name: 'Luis Pérez',
      address: 'luis@acme.co',
    });
    expect(out.from).toEqual({
      name: 'Luis Pérez · ACME',
      address: 'no-responder@notificaciones.debugploy.com',
    });
  });

  it('escapa el mensaje y respeta los saltos de línea', () => {
    const body = String(mail.render(data).html);
    expect(body).not.toContain('<script>');
    expect(body).toContain('&lt;script&gt;');
    expect(body).toMatch(/Va la propuesta\.\s*<br \/>/);
    expect(body).toContain('$1.500.000');
  });

  it('con logo lo adjunta en línea', () => {
    const logo = pngLogo(600, 104);
    const out = mail.render({ ...data, logo });
    expect(out.attachments[0]).toMatchObject({ cid: 'logo' });
    expect(String(out.html)).toContain('cid:logo');
    expect(String(out.html)).toContain('width="200"');
    expect(String(out.html)).toContain('height="35"');
  });
});
