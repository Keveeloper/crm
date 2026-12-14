import { Injectable } from '@nestjs/common';
import { Tool } from '@nestjs/mcp';
import * as z from 'zod';
import { ACCOUNT_TYPES } from '../accounts/account.entity.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { ContactsService } from '../contacts/contacts.service.js';
import { LEAD_STATUSES } from '../leads/lead.entity.js';
import { LeadsService } from '../leads/leads.service.js';
import { OpportunitiesService } from '../opportunities/opportunities.service.js';
import {
  OPPORTUNITY_STAGES,
  OPPORTUNITY_TYPES,
} from '../opportunities/opportunity.entity.js';
import { PriceBooksService } from '../pricebooks/price-books.service.js';
import { ProductsService } from '../products/products.service.js';
import { QUOTE_STATUSES } from '../quotes/quote.entity.js';
import { QuotesService } from '../quotes/quotes.service.js';
import {
  byId,
  date,
  LIMIT,
  mine,
  owner,
  page,
  READ_ONLY,
  search,
  toText,
} from './mcp.helpers.js';

const listAccounts = z.object({
  search: search('nombre, documento o ciudad'),
  type: z
    .enum(ACCOUNT_TYPES)
    .optional()
    .describe('prospect: prospecto, customer: cliente, partner: socio'),
  mine,
  page,
});
const listContacts = z.object({
  search: search('nombre o correo'),
  accountId: z.uuid().optional().describe('Solo los de esta cuenta'),
  page,
});
const listLeads = z.object({
  search: search('nombre, empresa, correo o documento'),
  status: z
    .enum(LEAD_STATUSES)
    .optional()
    .describe(
      'new: nuevo, contacted: contactado, following_up: en seguimiento, unqualified: no calificado, converted: convertido. Sin este filtro no salen los convertidos',
    ),
  mine,
  page,
});
const listOpportunities = z.object({
  search: search('nombre de la oportunidad o de la cuenta'),
  stage: z.enum(OPPORTUNITY_STAGES).optional(),
  type: z
    .enum(OPPORTUNITY_TYPES)
    .optional()
    .describe('new_business: nueva venta, renewal: renovación'),
  accountId: z.uuid().optional().describe('Solo las de esta cuenta'),
  closeFrom: date.optional().describe('Cierre estimado desde (AAAA-MM-DD)'),
  closeTo: date.optional().describe('Cierre estimado hasta, incluido'),
  mine,
  page,
});
const listQuotes = z.object({
  search: search('número, oportunidad o cuenta'),
  status: z
    .enum(QUOTE_STATUSES)
    .optional()
    .describe(
      'draft: borrador, sent: enviada, accepted: aceptada, rejected: rechazada',
    ),
  opportunityId: z.uuid().optional(),
  page,
});
const listProducts = z.object({
  search: search('nombre o código'),
  activeOnly: z
    .boolean()
    .default(true)
    .describe('false: también los inactivos'),
  page,
});
const listPriceBooks = z.object({ search: search('nombre'), page });

/** Consultas de ventas. Usan los mismos servicios y permisos que la API. */
@Injectable()
export class SalesTools {
  constructor(
    private readonly accounts: AccountsService,
    private readonly contacts: ContactsService,
    private readonly leads: LeadsService,
    private readonly opportunities: OpportunitiesService,
    private readonly quotes: QuotesService,
    private readonly products: ProductsService,
    private readonly priceBooks: PriceBooksService,
  ) {}

  @Tool({
    name: 'buscar_cuentas',
    title: 'Buscar cuentas',
    description:
      'Busca cuentas: empresas o personas que son clientes, prospectos o socios.',
    inputSchema: listAccounts,
    annotations: READ_ONLY,
  })
  @RequirePermission('accounts', 'view')
  async findAccounts({ mine, ...query }: z.infer<typeof listAccounts>) {
    return toText(
      await this.accounts.findAll({
        ...query,
        ownerId: owner(mine),
        limit: LIMIT,
      }),
    );
  }

  @Tool({
    name: 'ver_cuenta',
    title: 'Ver una cuenta',
    description:
      'Todos los datos de una cuenta. Sus contactos, oportunidades y casos se buscan aparte, con accountId.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('accounts', 'view')
  async findAccount({ id }: z.infer<typeof byId>) {
    return toText(await this.accounts.findOne(id));
  }

  @Tool({
    name: 'buscar_contactos',
    title: 'Buscar contactos',
    description: 'Busca contactos: las personas que trabajan en las cuentas.',
    inputSchema: listContacts,
    annotations: READ_ONLY,
  })
  @RequirePermission('contacts', 'view')
  async findContacts(query: z.infer<typeof listContacts>) {
    return toText(await this.contacts.findAll({ ...query, limit: LIMIT }));
  }

  @Tool({
    name: 'ver_contacto',
    title: 'Ver un contacto',
    description: 'Todos los datos de un contacto.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('contacts', 'view')
  async findContact({ id }: z.infer<typeof byId>) {
    return toText(await this.contacts.findOne(id));
  }

  @Tool({
    name: 'buscar_candidatos',
    title: 'Buscar candidatos',
    description:
      'Busca candidatos (leads): interesados que aún no son cuenta. Al convertirlos pasan a ser cuenta, contacto y oportunidad.',
    inputSchema: listLeads,
    annotations: READ_ONLY,
  })
  @RequirePermission('leads', 'view')
  async findLeads({ mine, ...query }: z.infer<typeof listLeads>) {
    return toText(
      await this.leads.findAll({
        ...query,
        ownerId: owner(mine),
        limit: LIMIT,
      }),
    );
  }

  @Tool({
    name: 'ver_candidato',
    title: 'Ver un candidato',
    description: 'Todos los datos de un candidato.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('leads', 'view')
  async findLead({ id }: z.infer<typeof byId>) {
    return toText(await this.leads.findOne(id));
  }

  @Tool({
    name: 'buscar_oportunidades',
    title: 'Buscar oportunidades',
    description:
      'Busca oportunidades de venta por etapa, tipo, cuenta o fecha de cierre estimada. won es ganada y lost, perdida; las demás etapas siguen abiertas. amount va sin IVA.',
    inputSchema: listOpportunities,
    annotations: READ_ONLY,
  })
  @RequirePermission('opportunities', 'view')
  async findOpportunities({
    mine,
    ...query
  }: z.infer<typeof listOpportunities>) {
    return toText(
      await this.opportunities.findAll({
        ...query,
        ownerId: owner(mine),
        limit: LIMIT,
      }),
    );
  }

  @Tool({
    name: 'ver_oportunidad',
    title: 'Ver una oportunidad',
    description:
      'Una oportunidad con sus productos y la cotización sincronizada.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('opportunities', 'view')
  async findOpportunity({ id }: z.infer<typeof byId>) {
    return toText(await this.opportunities.findOne(id));
  }

  @Tool({
    name: 'resumen_ventas',
    title: 'Resumen de ventas',
    description:
      'Totales de la empresa: cuántas oportunidades abiertas hay y cuánto suman, y lo ganado en el mes actual (con las renovaciones aparte).',
    annotations: READ_ONLY,
  })
  @RequirePermission('opportunities', 'view')
  async salesSummary() {
    return toText(await this.opportunities.stats());
  }

  @Tool({
    name: 'buscar_cotizaciones',
    title: 'Buscar cotizaciones',
    description: 'Busca cotizaciones por número, estado, cuenta u oportunidad.',
    inputSchema: listQuotes,
    annotations: READ_ONLY,
  })
  @RequirePermission('quotes', 'view')
  async findQuotes(query: z.infer<typeof listQuotes>) {
    return toText(await this.quotes.findAll({ ...query, limit: LIMIT }));
  }

  @Tool({
    name: 'ver_cotizacion',
    title: 'Ver una cotización',
    description: 'Una cotización con sus productos, descuentos, IVA y totales.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('quotes', 'view')
  async findQuote({ id }: z.infer<typeof byId>) {
    return toText(await this.quotes.findOne(id));
  }

  @Tool({
    name: 'buscar_productos',
    title: 'Buscar productos',
    description:
      'Productos y servicios del catálogo, con su precio base sin IVA.',
    inputSchema: listProducts,
    annotations: READ_ONLY,
  })
  @RequirePermission('products', 'view')
  async findProducts(query: z.infer<typeof listProducts>) {
    return toText(await this.products.findAll({ ...query, limit: LIMIT }));
  }

  @Tool({
    name: 'buscar_listas_precios',
    title: 'Buscar listas de precios',
    description: 'Listas con precios especiales para algunas cuentas.',
    inputSchema: listPriceBooks,
    annotations: READ_ONLY,
  })
  @RequirePermission('pricebooks', 'view')
  async findPriceBooks(query: z.infer<typeof listPriceBooks>) {
    return toText(await this.priceBooks.findAll({ ...query, limit: LIMIT }));
  }

  @Tool({
    name: 'ver_lista_precios',
    title: 'Ver una lista de precios',
    description:
      'Una lista con el precio de cada producto. Los que no aparecen usan su precio base.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('pricebooks', 'view')
  async findPriceBook({ id }: z.infer<typeof byId>) {
    return toText(await this.priceBooks.findOne(id));
  }
}
