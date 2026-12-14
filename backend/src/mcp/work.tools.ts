import { Injectable } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AuthenticationContext } from '@nestjs/authentication';
import { Tool } from '@nestjs/mcp';
import * as z from 'zod';
import { ActivitiesService } from '../activities/activities.service.js';
import { TASK_PRIORITIES } from '../activities/activity.entity.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { CASE_PRIORITIES, CASE_STATUSES } from '../cases/case.entity.js';
import { CasesService } from '../cases/cases.service.js';
import { CallsService } from '../calls/calls.service.js';
import { RELATED_TYPES } from '../common/database/related-record.js';
import { assertPermission } from '../common/permissions/assert-permission.js';
import { APP_MODULES } from '../common/permissions/permissions.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { DocumentsService } from '../documents/documents.service.js';
import { DOCUMENT_PARENT_TYPES } from '../documents/dto/document.dto.js';
import { HistoryService } from '../history/history.service.js';
import { NotesService } from '../notes/notes.service.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { UsersService } from '../users/users.service.js';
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

const listTasks = z.object({
  search: search('asunto o descripción'),
  openOnly: z.boolean().default(true).describe('true: sin las completadas'),
  overdue: z.boolean().default(false).describe('true: solo las vencidas'),
  priority: z.enum(TASK_PRIORITIES).optional(),
  mine,
  page,
});
const listCases = z.object({
  search: search('número, asunto o cuenta'),
  status: z
    .enum(CASE_STATUSES)
    .optional()
    .describe(
      'new: nuevo, in_progress: en proceso, waiting: en espera, closed: cerrado',
    ),
  openOnly: z
    .boolean()
    .default(false)
    .describe('true: todos menos los cerrados'),
  priority: z.enum(CASE_PRIORITIES).optional(),
  accountId: z.uuid().optional().describe('Solo los de esta cuenta'),
  mine,
  page,
});
const calendarRange = z.object({
  from: date.describe('Primer día (AAAA-MM-DD)'),
  to: date.describe('Último día, incluido. Máximo 99 días'),
});
const activityOf = z.object({
  relatedType: z.enum(RELATED_TYPES).describe('Tipo de registro'),
  relatedId: z.uuid().describe('Id del registro'),
});

const listLogs = z.object({
  search: search('asunto, texto o nombre del registro relacionado'),
  relatedType: z
    .enum(RELATED_TYPES)
    .optional()
    .describe('Solo las ligadas a este tipo de registro'),
  mine,
  page,
});
const documentsOf = z.object({
  parentType: z
    .enum(DOCUMENT_PARENT_TYPES)
    .describe('leads: candidato, accounts: cuenta'),
  parentId: z.uuid().describe('Id del candidato o la cuenta'),
});
const historyOf = z.object({
  module: z
    .enum(APP_MODULES)
    .exclude(['dashboard'])
    .describe('Tipo de registro; calendar: reuniones'),
  id: z.uuid().describe('Id del registro'),
  page,
});

const DAY = 86_400_000;
/** Medianoche en Colombia. */
const startOf = (day: string) => new Date(`${day}T00:00:00-05:00`);

/** Consultas del trabajo diario y del servicio al cliente. */
@Injectable()
export class WorkTools {
  constructor(
    private readonly auth: AuthenticationContext,
    private readonly organizations: OrganizationsService,
    private readonly users: UsersService,
    private readonly tasks: TasksService,
    private readonly calendar: CalendarService,
    private readonly cases: CasesService,
    private readonly activities: ActivitiesService,
    private readonly calls: CallsService,
    private readonly notes: NotesService,
    private readonly documents: DocumentsService,
    private readonly history: HistoryService,
  ) {}

  @Tool({
    name: 'mi_usuario',
    title: 'Mi usuario',
    description:
      'Quién está conectado, su empresa y la fecha y hora actual en Colombia. Úsala antes de responder sobre "hoy", "esta semana" o "este mes".',
    annotations: READ_ONLY,
  })
  @Can.Anyone()
  async me() {
    const { name, email, role } = this.auth.requireUser();
    const organization = await this.organizations.findCurrent();
    return toText({
      name,
      email,
      role,
      company: organization.name,
      now: new Date().toLocaleString('es-CO', {
        timeZone: 'America/Bogota',
        dateStyle: 'full',
        timeStyle: 'short',
      }),
    });
  }

  @Tool({
    name: 'buscar_usuarios',
    title: 'Buscar usuarios',
    description:
      'Personas activas de la empresa (id y nombre), para asignarles trabajo.',
    annotations: READ_ONLY,
  })
  @Can.Anyone()
  async findUsers() {
    return toText(await this.users.lookup());
  }

  @Tool({
    name: 'buscar_tareas',
    title: 'Buscar tareas',
    description:
      'Tareas con su fecha límite, responsable y registro relacionado.',
    inputSchema: listTasks,
    annotations: READ_ONLY,
  })
  @RequirePermission('tasks', 'view')
  async findTasks({ mine, ...query }: z.infer<typeof listTasks>) {
    return toText(
      await this.tasks.findAll({
        ...query,
        assignedToId: owner(mine),
        limit: LIMIT,
      }),
    );
  }

  @Tool({
    name: 'ver_calendario',
    title: 'Ver el calendario',
    description:
      'Reuniones y tareas entre dos fechas, en el calendario del usuario y en los que le comparten.',
    inputSchema: calendarRange,
    annotations: READ_ONLY,
  })
  @RequirePermission('calendar', 'view')
  async findEvents({ from, to }: z.infer<typeof calendarRange>) {
    return toText(
      await this.calendar.findRange(
        startOf(from),
        new Date(startOf(to).getTime() + DAY),
      ),
    );
  }

  @Tool({
    name: 'buscar_casos',
    title: 'Buscar casos',
    description:
      'Busca casos de servicio al cliente por estado, prioridad o cuenta.',
    inputSchema: listCases,
    annotations: READ_ONLY,
  })
  @RequirePermission('cases', 'view')
  async findCases({ mine, ...query }: z.infer<typeof listCases>) {
    return toText(
      await this.cases.findAll({
        ...query,
        ownerId: owner(mine),
        limit: LIMIT,
      }),
    );
  }

  @Tool({
    name: 'ver_caso',
    title: 'Ver un caso',
    description: 'Todos los datos de un caso, con su descripción y solución.',
    inputSchema: byId,
    annotations: READ_ONLY,
  })
  @RequirePermission('cases', 'view')
  async findCase({ id }: z.infer<typeof byId>) {
    return toText(await this.cases.findOne(id));
  }

  /** El permiso depende del registro: lo revisa ActivitiesService. */
  @Tool({
    name: 'ver_actividad',
    title: 'Ver la actividad de un registro',
    description:
      'Llamadas, reuniones, notas y tareas de un registro: sirve para saber en qué va un cliente.',
    inputSchema: activityOf,
    annotations: READ_ONLY,
  })
  @Can.Anyone()
  async findActivity({ relatedType, relatedId }: z.infer<typeof activityOf>) {
    return toText(await this.activities.findFor(relatedType, relatedId));
  }

  @Tool({
    name: 'buscar_llamadas',
    title: 'Buscar llamadas',
    description: 'Llamadas registradas, de la más reciente a la más antigua.',
    inputSchema: listLogs,
    annotations: READ_ONLY,
  })
  @RequirePermission('calls', 'view')
  async findCalls(query: z.infer<typeof listLogs>) {
    return toText(await this.calls.findAll({ ...query, limit: LIMIT }));
  }

  @Tool({
    name: 'buscar_notas',
    title: 'Buscar notas',
    description: 'Notas escritas, de la más reciente a la más antigua.',
    inputSchema: listLogs,
    annotations: READ_ONLY,
  })
  @RequirePermission('notes', 'view')
  async findNotes(query: z.infer<typeof listLogs>) {
    return toText(await this.notes.findAll({ ...query, limit: LIMIT }));
  }

  /** El permiso depende del registro: lo revisa DocumentsService. */
  @Tool({
    name: 'ver_documentos',
    title: 'Ver los documentos',
    description:
      'Documentos (enlaces de Google Drive) de un candidato o cuenta, y el estado de los obligatorios.',
    inputSchema: documentsOf,
    annotations: READ_ONLY,
  })
  @Can.Anyone()
  async findDocuments({ parentType, parentId }: z.infer<typeof documentsOf>) {
    return toText(await this.documents.findFor(parentType, parentId));
  }

  @Tool({
    name: 'ver_historial',
    title: 'Ver el historial de un registro',
    description:
      'Qué campos cambiaron en un registro, quién los cambió y cuándo.',
    inputSchema: historyOf,
    annotations: READ_ONLY,
  })
  @Can.Anyone()
  async findHistory({ module, id, page }: z.infer<typeof historyOf>) {
    assertPermission(this.auth.requireUser(), module, 'view');
    return toText(await this.history.list(module, id, { page, limit: LIMIT }));
  }
}
