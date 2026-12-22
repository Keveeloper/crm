import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LogMailTransport, MailModule, ResendTransport } from '@nestjs/mail';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { AccountsModule } from './accounts/accounts.module.js';
import { ActivitiesModule } from './activities/activities.module.js';
import { ApiKeysModule } from './api-keys/api-keys.module.js';
import { AuthModule } from './auth/auth.module.js';
import './auth/auth.types.js';
import { PermissionPolicy } from './common/permissions/permission.policy.js';
import { CalendarModule } from './calendar/calendar.module.js';
import { CallsModule } from './calls/calls.module.js';
import { NotesModule } from './notes/notes.module.js';
import { CasesModule } from './cases/cases.module.js';
import { typeOrmOptions } from './database/typeorm.config.js';
import { ContactsModule } from './contacts/contacts.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { HealthController } from './health/health.controller.js';
import { HistoryModule } from './history/history.module.js';
import { LeadsModule } from './leads/leads.module.js';
import { CrmMcpModule } from './mcp/mcp.module.js';
import { OAuthModule } from './oauth/oauth.module.js';
import { OpportunitiesModule } from './opportunities/opportunities.module.js';
import { OrganizationsModule } from './organizations/organizations.module.js';
import { QuoteTemplatesModule } from './quote-templates/quote-templates.module.js';
import { PasskeysModule } from './passkeys/passkeys.module.js';
import { PriceBooksModule } from './pricebooks/price-books.module.js';
import { ProductsModule } from './products/products.module.js';
import { QuotesModule } from './quotes/quotes.module.js';
import { TasksModule } from './tasks/tasks.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // Las migraciones pendientes se aplican al arrancar (útil en Railway).
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...typeOrmOptions(process.env),
        migrationsRun: true,
      }),
    }),

    // Autenticación: JWT para usuarios y API Keys para integraciones.
    // Va ANTES de AuthorizationModule (orden de los guards globales).
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          ttl: (config.get<string>('JWT_TTL') ?? '12h') as Duration,
        },
        refreshToken: false,
      }),
    }),
    // Permisos: toda ruta debe declarar @RequirePermission, @AdminOnly, @Can.Anyone o @Public.
    AuthorizationModule.forRoot({ policies: [PermissionPolicy] }),

    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    // Correos: con RESEND_API_KEY se envían por Resend; sin ella (en local) el correo
    // y su enlace se muestran en la consola.
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.get<string>('RESEND_API_KEY');
        return {
          transport: apiKey
            ? new ResendTransport({ apiKey })
            : new LogMailTransport({ body: true }),
          from:
            config.get<string>('MAIL_FROM') ||
            'CRM <no-responder@notificaciones.debugploy.com>',
        };
      },
    }),

    OrganizationsModule,
    UsersModule,
    AuthModule,
    ApiKeysModule,
    PasskeysModule,
    HistoryModule,
    // Fase 2: ventas
    LeadsModule,
    AccountsModule,
    ContactsModule,
    ActivitiesModule,
    TasksModule,
    CalendarModule,
    CallsModule,
    NotesModule,
    DocumentsModule,
    // Fase 3: oportunidades y cotizaciones
    ProductsModule,
    PriceBooksModule,
    QuoteTemplatesModule,
    OpportunitiesModule,
    QuotesModule,
    // Servicio al cliente
    CasesModule,
    // Consultas desde Claude
    OAuthModule,
    CrmMcpModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
