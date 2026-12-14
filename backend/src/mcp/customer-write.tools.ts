import { Injectable } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Tool } from '@nestjs/mcp';
import * as z from 'zod';
import { ACCOUNT_TYPES, INDUSTRIES } from '../accounts/account.entity.js';
import { AccountsService } from '../accounts/accounts.service.js';
import {
  CASE_ORIGINS,
  CASE_PRIORITIES,
  CASE_STATUSES,
  CASE_TYPES,
} from '../cases/case.entity.js';
import { CasesService } from '../cases/cases.service.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { TAX_ID_TYPES } from '../common/tax-id.js';
import { ContactsService } from '../contacts/contacts.service.js';
import {
  DOCUMENT_STATUSES,
  DOCUMENT_TYPES,
} from '../documents/document.entity.js';
import { DocumentsService } from '../documents/documents.service.js';
import { DOCUMENT_PARENT_TYPES } from '../documents/dto/document.dto.js';
import { EDITABLE_LEAD_STATUSES } from '../leads/dto/lead-fields.dto.js';
import { LEAD_SOURCES } from '../leads/lead.entity.js';
import { LeadsService } from '../leads/leads.service.js';
import { toText } from './mcp.helpers.js';
import {
  allowDuplicates,
  CREATE,
  EDIT,
  email,
  KEEP,
  link,
  name,
  ownerId,
  recordId,
  text,
  withDetails,
} from './write.helpers.js';

const leadFields = {
  company: text(150).describe('Empresa'),
  title: text(100).describe('Cargo'),
  email,
  phone: text(40),
  website: text(200),
  taxId: text(30).describe('Documento de la empresa, ej. NIT'),
  city: text(100),
  description: text(10_000),
  source: z.enum(LEAD_SOURCES).optional().describe('De dónde llegó'),
  status: z.enum(EDITABLE_LEAD_STATUSES).optional(),
  ownerId,
};
const createLead = z.object({
  name: name(2, 150).describe('Nombre de la persona'),
  ...leadFields,
  allowDuplicates,
});
const updateLead = z.object({
  id: recordId('el candidato'),
  name: name(2, 150).optional(),
  ...leadFields,
});
const convertLead = z.object({
  id: recordId('el candidato'),
  existingAccountId: z
    .uuid()
    .optional()
    .describe('Para asociarlo a una cuenta que ya existe en vez de crear otra'),
  accountType: z
    .enum(ACCOUNT_TYPES)
    .optional()
    .describe('Tipo de la cuenta nueva. Sin enviarlo, customer (cliente)'),
  opportunityName: name(2, 150)
    .optional()
    .describe('Si se envía, también crea una oportunidad con este nombre'),
});

const accountFields = {
  type: z
    .enum(ACCOUNT_TYPES)
    .optional()
    .describe('prospect: prospecto, customer: cliente, partner: socio'),
  industry: z.enum(INDUSTRIES).nullish(),
  taxIdType: z.enum(TAX_ID_TYPES).optional().describe('Tipo de documento'),
  taxId: text(30).describe('Número del documento'),
  website: text(200),
  phone: text(40),
  email,
  address: text(200),
  city: text(100),
  description: text(10_000),
  driveFolderUrl: link.nullish().describe('Carpeta de Google Drive'),
  ownerId,
  priceBookId: z
    .uuid()
    .nullish()
    .describe('Lista de precios de sus cotizaciones (null: precios base)'),
};
const createAccount = z.object({
  name: name(2, 150),
  ...accountFields,
  allowDuplicates,
});
const updateAccount = z.object({
  id: recordId('la cuenta'),
  name: name(2, 150).optional(),
  ...accountFields,
});

const contactFields = {
  title: text(100).describe('Cargo'),
  email,
  phone: text(40),
  isPrimary: z
    .boolean()
    .optional()
    .describe('Contacto principal: le quita la marca a los demás de la cuenta'),
  description: text(10_000),
};
const createContact = z.object({
  accountId: recordId('la cuenta donde trabaja'),
  name: name(2, 150),
  ...contactFields,
});
const updateContact = z.object({
  id: recordId('el contacto'),
  accountId: z.uuid().optional().describe('Para moverlo a otra cuenta'),
  name: name(2, 150).optional(),
  ...contactFields,
});

const caseFields = {
  description: text(10_000),
  status: z
    .enum(CASE_STATUSES)
    .optional()
    .describe(
      'new: nuevo, in_progress: en proceso, waiting: en espera, closed: cerrado',
    ),
  priority: z.enum(CASE_PRIORITIES).optional(),
  type: z
    .enum(CASE_TYPES)
    .optional()
    .describe(
      'question: pregunta, problem: problema, request: solicitud, billing: facturación',
    ),
  origin: z.enum(CASE_ORIGINS).optional().describe('Por dónde llegó'),
  accountId: z.uuid().nullish(),
  contactId: z
    .uuid()
    .nullish()
    .describe('Debe ser un contacto de la misma cuenta'),
  ownerId,
  resolution: text(5000).describe('Cómo se resolvió'),
};
const createCase = z.object({ subject: name(2, 200), ...caseFields });
const updateCase = z.object({
  id: recordId('el caso'),
  subject: name(2, 200).optional(),
  ...caseFields,
});

const documentType = z
  .enum(DOCUMENT_TYPES)
  .describe(
    'chamber_of_commerce: cámara de comercio, legal_rep_id: cédula del representante legal, contract: contrato, other: otro',
  );
const documentUrl = link.describe('Enlace del archivo en Google Drive');
const addDocument = z.object({
  parentType: z
    .enum(DOCUMENT_PARENT_TYPES)
    .describe('leads: candidato, accounts: cuenta'),
  parentId: recordId('el candidato o la cuenta'),
  name: name(1, 150),
  type: documentType,
  url: documentUrl,
});
const updateDocument = z.object({
  id: recordId('el documento'),
  name: name(1, 150).optional(),
  type: documentType.optional(),
  url: documentUrl.optional(),
  status: z
    .enum(DOCUMENT_STATUSES)
    .optional()
    .describe(
      'pending: pendiente, approved: aprobado, rejected: rechazado. Solo cuando el usuario diga que ya lo revisó',
    ),
});

/** Crear y editar clientes: candidatos, cuentas, contactos, casos y documentos. */
@Injectable()
export class CustomerWriteTools {
  constructor(
    private readonly leads: LeadsService,
    private readonly accounts: AccountsService,
    private readonly contacts: ContactsService,
    private readonly cases: CasesService,
    private readonly documents: DocumentsService,
  ) {}

  @Tool({
    name: 'crear_candidato',
    title: 'Crear un candidato',
    description:
      'Crea un candidato. Si ya hay un candidato o cuenta con el mismo documento o correo no lo crea y devuelve los parecidos.',
    inputSchema: createLead,
    ...CREATE,
  })
  @RequirePermission('leads', 'edit')
  createLead({ allowDuplicates, ...input }: z.infer<typeof createLead>) {
    return withDetails(() => this.leads.create(input, allowDuplicates));
  }

  @Tool({
    name: 'editar_candidato',
    title: 'Editar un candidato',
    description: `Cambia los datos o el estado de un candidato. Para convertirlo usa convertir_candidato. ${KEEP}`,
    inputSchema: updateLead,
    ...EDIT,
  })
  @RequirePermission('leads', 'edit')
  async updateLead({ id, ...changes }: z.infer<typeof updateLead>) {
    return toText(await this.leads.update(id, changes));
  }

  /** Saltarse los documentos obligatorios queda solo para un administrador, desde el CRM. */
  @Tool({
    name: 'convertir_candidato',
    title: 'Convertir un candidato',
    description:
      'Convierte un candidato en cuenta y contacto, y si se pide, en oportunidad. No se puede deshacer. Exige sus documentos obligatorios aprobados: si faltan, dice cuáles.',
    inputSchema: convertLead,
    ...EDIT,
  })
  @RequirePermission('leads', 'edit')
  convertLead({ id, ...input }: z.infer<typeof convertLead>) {
    return withDetails(() => this.leads.convert(id, input));
  }

  @Tool({
    name: 'crear_cuenta',
    title: 'Crear una cuenta',
    description:
      'Crea una cuenta. Si ya hay otra con el mismo documento o nombre no la crea y devuelve las parecidas.',
    inputSchema: createAccount,
    ...CREATE,
  })
  @RequirePermission('accounts', 'edit')
  createAccount({ allowDuplicates, ...input }: z.infer<typeof createAccount>) {
    return withDetails(() => this.accounts.create(input, allowDuplicates));
  }

  @Tool({
    name: 'editar_cuenta',
    title: 'Editar una cuenta',
    description: `Cambia los datos de una cuenta. ${KEEP}`,
    inputSchema: updateAccount,
    ...EDIT,
  })
  @RequirePermission('accounts', 'edit')
  async updateAccount({ id, ...changes }: z.infer<typeof updateAccount>) {
    return toText(await this.accounts.update(id, changes));
  }

  @Tool({
    name: 'crear_contacto',
    title: 'Crear un contacto',
    description:
      'Crea un contacto en una cuenta. Antes revisa con buscar_contactos que no exista.',
    inputSchema: createContact,
    ...CREATE,
  })
  @RequirePermission('contacts', 'edit')
  async createContact(input: z.infer<typeof createContact>) {
    return toText(await this.contacts.create(input));
  }

  @Tool({
    name: 'editar_contacto',
    title: 'Editar un contacto',
    description: `Cambia los datos de un contacto. ${KEEP}`,
    inputSchema: updateContact,
    ...EDIT,
  })
  @RequirePermission('contacts', 'edit')
  async updateContact({ id, ...changes }: z.infer<typeof updateContact>) {
    return toText(await this.contacts.update(id, changes));
  }

  @Tool({
    name: 'crear_caso',
    title: 'Crear un caso',
    description: 'Abre un caso de servicio al cliente.',
    inputSchema: createCase,
    ...CREATE,
  })
  @RequirePermission('cases', 'edit')
  async createCase(input: z.infer<typeof createCase>) {
    return toText(await this.cases.create(input));
  }

  @Tool({
    name: 'editar_caso',
    title: 'Editar un caso',
    description: `Cambia un caso, lo asigna o lo cierra con su solución. ${KEEP}`,
    inputSchema: updateCase,
    ...EDIT,
  })
  @RequirePermission('cases', 'edit')
  async updateCase({ id, ...changes }: z.infer<typeof updateCase>) {
    return toText(await this.cases.update(id, changes));
  }

  /** El permiso depende del registro: lo revisa DocumentsService. */
  @Tool({
    name: 'agregar_documento',
    title: 'Agregar un documento',
    description:
      'Agrega el enlace de Google Drive de un documento a un candidato o cuenta. Queda pendiente de aprobar.',
    inputSchema: addDocument,
    ...CREATE,
  })
  @Can.Anyone()
  async addDocument(input: z.infer<typeof addDocument>) {
    return toText(await this.documents.create(input));
  }

  @Tool({
    name: 'editar_documento',
    title: 'Editar un documento',
    description:
      'Cambia un documento, lo aprueba o lo rechaza. Envía solo lo que cambia.',
    inputSchema: updateDocument,
    ...EDIT,
  })
  @Can.Anyone()
  async updateDocument({ id, ...changes }: z.infer<typeof updateDocument>) {
    return toText(await this.documents.update(id, changes));
  }
}
