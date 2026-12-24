import { describe, expect, it } from 'vitest';
import { imageSize, inlineLogo } from './branded-mail.js';

/** Encabezado de un PNG con esas medidas: basta para leerlas. */
function png(width: number, height: number) {
  const file = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(file);
  file.write('IHDR', 12, 'latin1');
  file.writeUInt32BE(width, 16);
  file.writeUInt32BE(height, 20);
  return file;
}

const pngLogo = (width: number, height: number) =>
  `data:image/png;base64,${png(width, height).toString('base64')}`;

/** JPEG con un segmento APP0 antes de las medidas (SOF0). */
function jpeg(width: number, height: number) {
  const app0 = [0xff, 0xe0, 0x00, 0x04, 0x00, 0x00];
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08];
  const size = Buffer.alloc(4);
  size.writeUInt16BE(height, 0);
  size.writeUInt16BE(width, 2);
  return Buffer.concat([
    Buffer.from([0xff, 0xd8, ...app0, ...sof]),
    size,
    Buffer.alloc(12),
  ]);
}

describe('imageSize', () => {
  it('lee PNG y JPEG', () => {
    expect(imageSize(png(600, 104))).toEqual({ width: 600, height: 104 });
    expect(imageSize(jpeg(320, 240))).toEqual({ width: 320, height: 240 });
    expect(imageSize(Buffer.from('nada'))).toBeNull();
  });
});

describe('inlineLogo', () => {
  it('logo ancho: se ajusta al ancho y conserva la proporción', () => {
    // 600 × 104 a 40 de alto mediría 231 de ancho: manda el ancho máximo (200).
    expect(inlineLogo(pngLogo(600, 104))).toMatchObject({
      width: 200,
      height: 35,
    });
  });

  it('logo cuadrado: se ajusta al alto', () => {
    expect(inlineLogo(pngLogo(512, 512))).toMatchObject({
      width: 40,
      height: 40,
    });
  });

  it('logo pequeño: no se agranda', () => {
    expect(inlineLogo(pngLogo(120, 30))).toMatchObject({
      width: 120,
      height: 30,
    });
  });

  it('JPEG y archivos que no son imagen', () => {
    const jpg = `data:image/jpeg;base64,${jpeg(400, 100).toString('base64')}`;
    expect(inlineLogo(jpg)).toMatchObject({ width: 160, height: 40 });
    expect(inlineLogo('data:image/png;base64,AAAA')).toBeNull();
    expect(inlineLogo(null)).toBeNull();
  });
});
