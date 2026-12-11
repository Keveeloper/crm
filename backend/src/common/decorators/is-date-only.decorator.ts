import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

/** Fecha sin hora: `2026-12-31`. */
export const IsDateOnly = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, {
      message: '$property debe tener el formato AAAA-MM-DD',
    }),
    IsISO8601({ strict: true }),
  );
