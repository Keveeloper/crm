import { SnakeNamingStrategy } from 'typeorm-naming-strategies';
import type { DataSourceOptions } from 'typeorm';
import { Account } from '../accounts/account.entity.js';
import { Activity } from '../activities/activity.entity.js';
import { ApiKey } from '../api-keys/api-key.entity.js';
import { CalendarShare } from '../calendar/calendar-share.entity.js';
import { SupportCase } from '../cases/case.entity.js';
import { Contact } from '../contacts/contact.entity.js';
import { CrmDocument } from '../documents/document.entity.js';
import { Lead } from '../leads/lead.entity.js';
import { OpportunityItem } from '../opportunities/opportunity-item.entity.js';
import { Opportunity } from '../opportunities/opportunity.entity.js';
import { PriceBookEntry } from '../pricebooks/price-book-entry.entity.js';
import { PriceBook } from '../pricebooks/price-book.entity.js';
import { Product } from '../products/product.entity.js';
import { QuoteTemplate } from '../quote-templates/quote-template.entity.js';
import { QuoteItem } from '../quotes/quote-item.entity.js';
import { Quote } from '../quotes/quote.entity.js';
import { FieldHistory } from '../history/field-history.entity.js';
import { AppConnection } from '../oauth/app-connection.entity.js';
import { OAuthClient } from '../oauth/oauth-client.entity.js';
import { PasskeyChallenge } from '../passkeys/passkey-challenge.entity.js';
import { PasswordLink } from '../invitations/password-link.entity.js';
import { Passkey } from '../passkeys/passkey.entity.js';
import { Organization } from '../organizations/organization.entity.js';
import { User } from '../users/user.entity.js';

/** Agrega aquí cada entidad nueva. */
export const ENTITIES = [
  Organization,
  User,
  ApiKey,
  FieldHistory,
  Lead,
  Account,
  Contact,
  Activity,
  CalendarShare,
  CrmDocument,
  Product,
  PriceBook,
  PriceBookEntry,
  Opportunity,
  OpportunityItem,
  Quote,
  QuoteItem,
  QuoteTemplate,
  SupportCase,
  OAuthClient,
  AppConnection,
  Passkey,
  PasswordLink,
  PasskeyChallenge,
];

const migrationsGlob = `${import.meta.dirname.replace(/\\/g, '/')}/migrations/*.js`;

/** Configuración compartida por la app y por el CLI de migraciones. */
export function typeOrmOptions(
  env: Record<string, string | undefined>,
): DataSourceOptions {
  return {
    type: 'postgres',
    // gen_random_uuid() viene incluido en Postgres 13+ (sin extensiones).
    uuidExtension: 'pgcrypto',
    url: env.DATABASE_URL,
    ssl: env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
    entities: ENTITIES,
    migrations: [migrationsGlob],
    namingStrategy: new SnakeNamingStrategy(),
    // Nunca true: el esquema solo cambia con migraciones.
    synchronize: false,
  };
}
