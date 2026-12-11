/** Bloque con título y descripción (módulo incluido o paso). */
export interface ProposalBlock {
  title: string;
  text?: string | null;
}

/**
 * Contenido comercial del producto que sale en el PDF de sus cotizaciones.
 * Todo es opcional menos el título: lo que falte no se imprime.
 */
export interface Proposal {
  /** Texto pequeño sobre el título. */
  kicker?: string | null;
  title: string;
  /** Final del título, resaltado en verde (ej. el nombre del plan). */
  highlight?: string | null;
  intro?: string | null;
  /** Etiquetas cortas bajo la introducción. */
  tags?: string[];
  /** Nota bajo el precio (ej. "Sin cobro por usuario"). */
  priceNote?: string | null;
  /** Condición que acompaña al total (ej. "Mes a mes, sin permanencia"). */
  totalNote?: string | null;
  modules?: ProposalBlock[];
  benefits?: string[];
  /** Funcionalidades que no incluye. */
  extras?: string[];
  extrasNote?: string | null;
  steps?: ProposalBlock[];
  ctaTitle?: string | null;
  ctaText?: string | null;
  /** Letra pequeña al final. */
  disclaimer?: string | null;
}
