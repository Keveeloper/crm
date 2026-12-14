import { Injectable } from '@nestjs/common';
import { Tool } from '@nestjs/mcp';
import * as z from 'zod';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { OpportunitiesService } from '../opportunities/opportunities.service.js';
import {
  OPPORTUNITY_STAGES,
  OPPORTUNITY_TYPES,
} from '../opportunities/opportunity.entity.js';
import { PriceBooksService } from '../pricebooks/price-books.service.js';
import {
  BILLING_PERIODS,
  PRODUCT_FAMILIES,
} from '../products/product.entity.js';
import { ProductsService } from '../products/products.service.js';
import { QUOTE_STATUSES } from '../quotes/quote.entity.js';
import { QuotesService } from '../quotes/quotes.service.js';
import { date, toText } from './mcp.helpers.js';
import {
  CREATE,
  EDIT,
  KEEP,
  money,
  name,
  ownerId,
  percent,
  recordId,
  text,
} from './write.helpers.js';

const opportunityFields = {
  contactId: z
    .uuid()
    .nullish()
    .describe('Debe ser un contacto de la misma cuenta'),
  type: z
    .enum(OPPORTUNITY_TYPES)
    .optional()
    .describe('new_business: nueva venta, renewal: renovación'),
  stage: z
    .enum(OPPORTUNITY_STAGES)
    .optional()
    .describe('won: ganada, lost: perdida; las demás siguen abiertas'),
  probability: z
    .number()
    .int()
    .min(0)
    .max(100)
    .optional()
    .describe('En %. Sin enviarla, la de la etapa'),
  amount: money(99_999_999_999)
    .optional()
    .describe(
      'Valor sin IVA. Con una cotización sincronizada lo define ella y no se puede cambiar',
    ),
  closeDate: date.nullish().describe('Cierre estimado (AAAA-MM-DD)'),
  lostReason: text(300).describe('Por qué se perdió'),
  description: text(5000),
  ownerId,
};
const createOpportunity = z.object({
  name: name(2, 150),
  accountId: recordId('la cuenta'),
  ...opportunityFields,
});
const updateOpportunity = z.object({
  id: recordId('la oportunidad'),
  name: name(2, 150).optional(),
  accountId: z.uuid().optional().describe('Para pasarla a otra cuenta'),
  ...opportunityFields,
});

const billingPeriod = z
  .enum(BILLING_PERIODS)
  .optional()
  .describe('one_time: pago único, monthly: mensual, yearly: anual');
const quoteItem = z
  .object({
    productId: z
      .uuid()
      .nullish()
      .describe('Producto del catálogo: lo que no envíes se toma de él'),
    name: name(1, 150).optional().describe('Obligatorio si no hay producto'),
    description: text(1000),
    quantity: z.number().min(0.01).max(999_999).multipleOf(0.01),
    unitPrice: money(999_999_999)
      .optional()
      .describe('Precio unitario sin IVA. Obligatorio si no hay producto'),
    billingPeriod,
    condition: text(100).describe(
      'Condición para el PDF, ej. Usuarios ilimitados',
    ),
    discountRate: percent.optional().describe('Descuento en %'),
    taxRate: percent.optional().describe('IVA en %'),
  })
  .refine(
    (item) =>
      item.productId ||
      (item.name !== undefined && item.unitPrice !== undefined),
    'Sin producto, envía name y unitPrice',
  );
const quoteFields = {
  priceBookId: z
    .uuid()
    .nullish()
    .describe('Lista de precios. Sin enviarla, la de la cuenta'),
  validUntil: date.nullish().describe('Válida hasta (AAAA-MM-DD)'),
  notes: text(5000).describe('Notas y condiciones que salen en el PDF'),
  items: z
    .array(quoteItem)
    .max(100)
    .optional()
    .describe(
      'Lista completa de líneas. Al editar reemplaza las anteriores: incluye también las que no cambian',
    ),
};
const createQuote = z.object({
  opportunityId: recordId('la oportunidad'),
  ...quoteFields,
});
const updateQuote = z.object({ id: recordId('la cotización'), ...quoteFields });
const setQuoteStatus = z.object({
  id: recordId('la cotización'),
  status: z
    .enum(QUOTE_STATUSES)
    .describe(
      'draft: borrador, sent: enviada, accepted: aceptada, rejected: rechazada',
    ),
});
const syncQuote = z.object({
  id: recordId('la cotización'),
  sync: z
    .boolean()
    .default(true)
    .describe('false: deja de sincronizarla; la oportunidad conserva su valor'),
});

const price = money(999_999_999).describe('Precio de lista, sin IVA');
const productFields = {
  code: name(1, 50).nullish(),
  family: z
    .enum(PRODUCT_FAMILIES)
    .optional()
    .describe('software: software, services: servicios, support: soporte'),
  taxRate: percent.optional().describe('IVA en %. Por defecto 19'),
  billingPeriod,
  isActive: z
    .boolean()
    .optional()
    .describe('false: ya no se ofrece en cotizaciones nuevas'),
  description: text(2000),
};
const createProduct = z.object({ name: name(2, 150), price, ...productFields });
const updateProduct = z.object({
  id: recordId('el producto'),
  name: name(2, 150).optional(),
  price: price.optional(),
  ...productFields,
});

const priceBookFields = {
  description: text(2000),
  isActive: z.boolean().optional(),
};
const createPriceBook = z.object({ name: name(2, 150), ...priceBookFields });
const updatePriceBook = z.object({
  id: recordId('la lista de precios'),
  name: name(2, 150).optional(),
  ...priceBookFields,
});
const setPrices = z.object({
  id: recordId('la lista de precios'),
  prices: z
    .array(
      z.object({
        productId: recordId('el producto'),
        price: price
          .nullable()
          .describe('Precio sin IVA; null lo quita y vuelve al precio base'),
      }),
    )
    .min(1)
    .max(500),
});

/** Crear y editar ventas: oportunidades, cotizaciones, productos y listas de precios. */
@Injectable()
export class SalesWriteTools {
  constructor(
    private readonly opportunities: OpportunitiesService,
    private readonly quotes: QuotesService,
    private readonly products: ProductsService,
    private readonly priceBooks: PriceBooksService,
  ) {}

  @Tool({
    name: 'crear_oportunidad',
    title: 'Crear una oportunidad',
    description: 'Crea una oportunidad de venta en una cuenta.',
    inputSchema: createOpportunity,
    ...CREATE,
  })
  @RequirePermission('opportunities', 'edit')
  async createOpportunity(input: z.infer<typeof createOpportunity>) {
    return toText(await this.opportunities.create(input));
  }

  @Tool({
    name: 'editar_oportunidad',
    title: 'Editar una oportunidad',
    description: `Cambia una oportunidad o la mueve de etapa. Una nueva venta se gana aceptando su cotización (cambiar_estado_cotizacion). Si ya está ganada, antes de cambiarla de etapa adviértele al usuario que puede estar facturada (primero va la nota crédito) y pide su confirmación. ${KEEP}`,
    inputSchema: updateOpportunity,
    ...EDIT,
  })
  @RequirePermission('opportunities', 'edit')
  async updateOpportunity({
    id,
    ...changes
  }: z.infer<typeof updateOpportunity>) {
    return toText(await this.opportunities.update(id, changes));
  }

  @Tool({
    name: 'crear_cotizacion',
    title: 'Crear una cotización',
    description:
      'Crea una cotización en borrador para una oportunidad. Busca antes los productos para usar su id y precio.',
    inputSchema: createQuote,
    ...CREATE,
  })
  @RequirePermission('quotes', 'edit')
  async createQuote(input: z.infer<typeof createQuote>) {
    return toText(await this.quotes.create(input));
  }

  @Tool({
    name: 'editar_cotizacion',
    title: 'Editar una cotización',
    description: `Cambia una cotización; solo se puede en borrador. ${KEEP}`,
    inputSchema: updateQuote,
    ...EDIT,
  })
  @RequirePermission('quotes', 'edit')
  async updateQuote({ id, ...changes }: z.infer<typeof updateQuote>) {
    return toText(await this.quotes.update(id, changes));
  }

  @Tool({
    name: 'cambiar_estado_cotizacion',
    title: 'Cambiar el estado de una cotización',
    description:
      'Marca una cotización como enviada, aceptada o rechazada, o la vuelve a borrador. No le envía nada al cliente. Al aceptarla se sincroniza con su oportunidad. Si la oportunidad ya está ganada, la aceptada no se puede cambiar: no la reabras para lograrlo sin que el usuario lo pida.',
    inputSchema: setQuoteStatus,
    ...EDIT,
  })
  @RequirePermission('quotes', 'edit')
  async setQuoteStatus({ id, status }: z.infer<typeof setQuoteStatus>) {
    return toText(await this.quotes.updateStatus(id, status));
  }

  @Tool({
    name: 'sincronizar_cotizacion',
    title: 'Sincronizar una cotización',
    description:
      'La oportunidad toma los productos y el valor de esta cotización, en lugar de los de la anterior.',
    inputSchema: syncQuote,
    ...EDIT,
  })
  @RequirePermission('quotes', 'edit')
  async syncQuote({ id, sync }: z.infer<typeof syncQuote>) {
    return toText(await (sync ? this.quotes.sync(id) : this.quotes.unsync(id)));
  }

  @Tool({
    name: 'crear_producto',
    title: 'Crear un producto',
    description: 'Agrega un producto o servicio al catálogo.',
    inputSchema: createProduct,
    ...CREATE,
  })
  @RequirePermission('products', 'edit')
  async createProduct(input: z.infer<typeof createProduct>) {
    return toText(await this.products.create(input));
  }

  @Tool({
    name: 'editar_producto',
    title: 'Editar un producto',
    description: `Cambia un producto o lo desactiva. Lo ya cotizado no cambia. ${KEEP}`,
    inputSchema: updateProduct,
    ...EDIT,
  })
  @RequirePermission('products', 'edit')
  async updateProduct({ id, ...changes }: z.infer<typeof updateProduct>) {
    return toText(await this.products.update(id, changes));
  }

  @Tool({
    name: 'crear_lista_precios',
    title: 'Crear una lista de precios',
    description:
      'Crea una lista de precios vacía. Sus precios se agregan con cambiar_precios.',
    inputSchema: createPriceBook,
    ...CREATE,
  })
  @RequirePermission('pricebooks', 'edit')
  async createPriceBook(input: z.infer<typeof createPriceBook>) {
    return toText(await this.priceBooks.create(input));
  }

  @Tool({
    name: 'editar_lista_precios',
    title: 'Editar una lista de precios',
    description: `Cambia el nombre o la descripción de una lista, o la desactiva. ${KEEP}`,
    inputSchema: updatePriceBook,
    ...EDIT,
  })
  @RequirePermission('pricebooks', 'edit')
  async updatePriceBook({ id, ...changes }: z.infer<typeof updatePriceBook>) {
    return toText(await this.priceBooks.update(id, changes));
  }

  /** La API reemplaza la lista completa; aquí solo se tocan los productos enviados. */
  @Tool({
    name: 'cambiar_precios',
    title: 'Cambiar precios de una lista',
    description:
      'Agrega, cambia o quita precios de una lista. Los productos que no envíes quedan igual.',
    inputSchema: setPrices,
    ...EDIT,
  })
  @RequirePermission('pricebooks', 'edit')
  async setPrices({ id, prices }: z.infer<typeof setPrices>) {
    const { entries } = await this.priceBooks.findOne(id);
    const all = new Map<string, number | null>(
      [...(entries ?? []), ...prices].map((e) => [e.productId, e.price]),
    );
    const next = [...all].flatMap(([productId, price]) =>
      price === null ? [] : [{ productId, price }],
    );
    return toText(await this.priceBooks.replaceEntries(id, next));
  }
}
