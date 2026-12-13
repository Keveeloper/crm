import { applyDecorators } from '@nestjs/common';
import { IsString, Matches, MaxLength } from 'class-validator';

/** Imagen PNG o JPEG como data URL (máx. ~65 KB; el front la reduce antes de enviarla). */
export const IsImageDataUrl = () =>
  applyDecorators(
    IsString(),
    MaxLength(90_000, { message: 'La imagen es muy pesada' }),
    Matches(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/, {
      message: 'La imagen debe ser PNG o JPEG',
    }),
  );
