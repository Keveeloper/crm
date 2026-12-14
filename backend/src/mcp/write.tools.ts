import { ConflictException, Injectable } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { Tool } from '@nestjs/mcp';
import * as z from 'zod';
import { ActivitiesService } from '../activities/activities.service.js';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../activities/activity.entity.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { RELATED_TYPES } from '../common/database/related-record.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { EDITABLE_LEAD_STATUSES } from '../leads/dto/lead-fields.dto.js';
import { LEAD_SOURCES } from '../leads/lead.entity.js';
import { LeadsService } from '../leads/leads.service.js';
import { WRITE_SCOPE } from '../oauth/scopes.js';
import { TasksService } from '../tasks/tasks.service.js';
import { CREATES, EDITS, toText } from './mcp.helpers.js';

const scopes = [WRITE_SCOPE];

/** Los servicios reciben los datos ya validados: aquí van los mismos límites de los DTO. */
const text = (max: number) => z.string().trim().max(max).nullish();
const subject = z.string().trim().min(1).max(200).describe('Asunto, corto');
const description = text(10_000).describe('Detalle');
const moment = z.iso
  .datetime({ offset: true })
  .describe('Fecha y hora con zona horaria, ej. 2026-12-20T15:00:00-05:00')
  .transform((value) => new Date(value));
const assignedToId = z
  .uuid()
  .optional()
  .describe('Responsable (ver buscar_usuarios). Sin enviarlo, quien la crea');
const relatedType = z
  .enum(RELATED_TYPES)
  .describe(
    'leads: candidato, accounts: cuenta, contacts: contacto, opportunities: oportunidad, cases: caso',
  );
const relatedId = z.uuid().describe('Id del registro');
/** Para tareas y reuniones: el registro es opcional, pero el tipo y el id van juntos. */
const optionalRelated = {
  relatedType: relatedType.optional(),
  relatedId: relatedId.optional(),
};

const createTask = z.object({
  subject,
  description,
  dueAt: moment.optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assignedToId,
  ...optionalRelated,
});
const updateTask = z.object({
  id: z.uuid().describe('Id de la tarea'),
  subject: subject.optional(),
  description,
  dueAt: moment.nullish(),
  status: z
    .enum(TASK_STATUSES)
    .optional()
    .describe(
      'pending: pendiente, in_progress: en proceso, completed: completada',
    ),
  priority: z.enum(TASK_PRIORITIES).optional(),
  assignedToId: z.uuid().optional(),
});
const logActivity = z.object({
  type: z.enum(['note', 'call']).describe('note: nota, call: llamada'),
  subject,
  description,
  dueAt: moment.optional().describe('Cuándo fue la llamada'),
  relatedType,
  relatedId,
});
const createMeeting = z.object({
  subject,
  description,
  dueAt: moment.describe('Inicio, con zona horaria'),
  endAt: moment.optional().describe('Fin. Sin enviarlo dura una hora'),
  location: text(255).describe('Lugar o enlace'),
  assignedToId,
  ...optionalRelated,
});

const leadFields = {
  company: text(150).describe('Empresa'),
  title: text(100).describe('Cargo'),
  email: z.email().max(180).nullish(),
  phone: text(40),
  website: text(200),
  taxId: text(30).describe('Documento de la empresa, ej. NIT'),
  city: text(100),
  description: text(10_000),
  source: z.enum(LEAD_SOURCES).optional().describe('De dónde llegó'),
  status: z.enum(EDITABLE_LEAD_STATUSES).optional(),
  ownerId: z.uuid().optional().describe('Propietario (ver buscar_usuarios)'),
};
const leadName = z.string().trim().min(2).max(150);
const createLead = z.object({
  name: leadName.describe('Nombre de la persona'),
  ...leadFields,
  allowDuplicates: z
    .boolean()
    .default(false)
    .describe(
      'true solo si el usuario, después de ver los parecidos, pide crearlo igual',
    ),
});
const updateLead = z.object({
  id: z.uuid().describe('Id del candidato'),
  name: leadName.optional(),
  ...leadFields,
});

const KEEP = 'Envía solo lo que cambia; null borra el dato.';

/**
 * Crear y editar. Solo aparecen si el usuario lo autorizó al conectar (WRITE_SCOPE);
 * además se aplican sus permisos, igual que en la API. No hay herramientas para eliminar.
 */
@Injectable()
export class WriteTools {
  constructor(
    private readonly tasks: TasksService,
    private readonly calendar: CalendarService,
    private readonly activities: ActivitiesService,
    private readonly leads: LeadsService,
  ) {}

  @Tool({
    name: 'crear_tarea',
    title: 'Crear una tarea',
    description: 'Crea una tarea, general o ligada a un registro.',
    inputSchema: createTask,
    annotations: CREATES,
    scopes,
  })
  @RequirePermission('tasks', 'edit')
  async createTask(input: z.infer<typeof createTask>) {
    return toText(await this.tasks.create(input));
  }

  @Tool({
    name: 'editar_tarea',
    title: 'Editar una tarea',
    description: `Cambia una tarea o la marca como completada. ${KEEP}`,
    inputSchema: updateTask,
    annotations: EDITS,
    scopes,
  })
  @RequirePermission('tasks', 'edit')
  async updateTask({ id, ...changes }: z.infer<typeof updateTask>) {
    return toText(await this.tasks.update(id, changes));
  }

  /** El permiso depende del registro: lo revisa ActivitiesService. */
  @Tool({
    name: 'registrar_actividad',
    title: 'Registrar una nota o llamada',
    description: 'Deja una nota o una llamada en la actividad de un registro.',
    inputSchema: logActivity,
    annotations: CREATES,
    scopes,
  })
  @Can.Anyone()
  async logActivity(input: z.infer<typeof logActivity>) {
    return toText(await this.activities.create(input));
  }

  @Tool({
    name: 'crear_reunion',
    title: 'Agendar una reunión',
    description:
      'Agenda una reunión en el calendario del CRM, opcionalmente ligada a un registro. No envía invitaciones.',
    inputSchema: createMeeting,
    annotations: CREATES,
    scopes,
  })
  @RequirePermission('calendar', 'edit')
  async createMeeting(input: z.infer<typeof createMeeting>) {
    return toText(await this.calendar.create(input));
  }

  @Tool({
    name: 'crear_candidato',
    title: 'Crear un candidato',
    description:
      'Crea un candidato. Si ya hay un candidato o cuenta con el mismo documento o correo no lo crea y devuelve los parecidos.',
    inputSchema: createLead,
    annotations: CREATES,
    scopes,
  })
  @RequirePermission('leads', 'edit')
  async createLead({ allowDuplicates, ...input }: z.infer<typeof createLead>) {
    try {
      return toText(await this.leads.create(input, allowDuplicates));
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      // La respuesta normal de un error solo lleva el mensaje: aquí importan los parecidos.
      return {
        isError: true,
        content: [{ type: 'text' as const, text: toText(error.getResponse()) }],
      };
    }
  }

  @Tool({
    name: 'editar_candidato',
    title: 'Editar un candidato',
    description: `Cambia los datos o el estado de un candidato. No sirve para convertirlo. ${KEEP}`,
    inputSchema: updateLead,
    annotations: EDITS,
    scopes,
  })
  @RequirePermission('leads', 'edit')
  async updateLead({ id, ...changes }: z.infer<typeof updateLead>) {
    return toText(await this.leads.update(id, changes));
  }
}
