import { Injectable } from '@nestjs/common';
import { Tool } from '@nestjs/mcp';
import * as z from 'zod';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../activities/activity.entity.js';
import { CalendarService } from '../calendar/calendar.service.js';
import { CallsService } from '../calls/calls.service.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { NotesService } from '../notes/notes.service.js';
import { TasksService } from '../tasks/tasks.service.js';
import { toText } from './mcp.helpers.js';
import {
  CREATE,
  EDIT,
  KEEP,
  name,
  recordId,
  related,
  text,
} from './write.helpers.js';

const subject = name(1, 200).describe('Asunto, corto');
const description = text(10_000).describe('Detalle');
const moment = z.iso
  .datetime({ offset: true })
  .describe('Fecha y hora con zona horaria, ej. 2026-12-20T15:00:00-05:00')
  .transform((value) => new Date(value));
const assignedToId = z
  .uuid()
  .optional()
  .describe('Responsable (ver buscar_usuarios). Sin enviarlo, quien la crea');

const taskFields = {
  description,
  priority: z.enum(TASK_PRIORITIES).optional(),
  assignedToId,
  ...related,
};
const createTask = z.object({
  subject,
  dueAt: moment.optional(),
  ...taskFields,
});
const updateTask = z.object({
  id: recordId('la tarea'),
  subject: subject.optional(),
  dueAt: moment.nullish(),
  status: z
    .enum(TASK_STATUSES)
    .optional()
    .describe(
      'pending: pendiente, in_progress: en proceso, completed: completada',
    ),
  ...taskFields,
});

const meetingFields = {
  description,
  endAt: moment
    .optional()
    .describe('Fin. Al crear, sin enviarlo dura una hora'),
  location: text(255).describe('Lugar o enlace'),
  assignedToId,
  ...related,
};
const createMeeting = z.object({
  subject,
  dueAt: moment.describe('Inicio, con zona horaria'),
  ...meetingFields,
});
const updateMeeting = z.object({
  id: recordId('la reunión'),
  subject: subject.optional(),
  dueAt: moment
    .optional()
    .describe('Nuevo inicio: al mover solo el inicio conserva su duración'),
  ...meetingFields,
});

const callFields = {
  description: description.describe('Qué se habló'),
  dueAt: moment.optional().describe('Cuándo fue, con zona horaria'),
  assignedToId: assignedToId.describe('Quién la hizo (ver buscar_usuarios)'),
  ...related,
};
const createCall = z.object({ subject, ...callFields });
const updateCall = z.object({
  id: recordId('la llamada'),
  subject: subject.optional(),
  ...callFields,
});

const noteFields = {
  description: description.describe('Contenido'),
  ...related,
};
const createNote = z.object({
  subject: subject.describe('Título, corto'),
  ...noteFields,
});
const updateNote = z.object({
  id: recordId('la nota'),
  subject: subject.optional(),
  ...noteFields,
});

/**
 * Crear y editar lo del día a día. Se aplican los permisos del usuario, igual que en la API.
 * No hay herramientas para eliminar.
 */
@Injectable()
export class ActivityWriteTools {
  constructor(
    private readonly tasks: TasksService,
    private readonly calendar: CalendarService,
    private readonly calls: CallsService,
    private readonly notes: NotesService,
  ) {}

  @Tool({
    name: 'crear_tarea',
    title: 'Crear una tarea',
    description: 'Crea una tarea, general o ligada a un registro.',
    inputSchema: createTask,
    ...CREATE,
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
    ...EDIT,
  })
  @RequirePermission('tasks', 'edit')
  async updateTask({ id, ...changes }: z.infer<typeof updateTask>) {
    return toText(await this.tasks.update(id, changes));
  }

  @Tool({
    name: 'crear_reunion',
    title: 'Agendar una reunión',
    description:
      'Agenda una reunión en el calendario del CRM, opcionalmente ligada a un registro. No envía invitaciones.',
    inputSchema: createMeeting,
    ...CREATE,
  })
  @RequirePermission('calendar', 'edit')
  async createMeeting(input: z.infer<typeof createMeeting>) {
    return toText(await this.calendar.create(input));
  }

  @Tool({
    name: 'editar_reunion',
    title: 'Editar una reunión',
    description: `Cambia o mueve una reunión. No avisa a los invitados. ${KEEP}`,
    inputSchema: updateMeeting,
    ...EDIT,
  })
  @RequirePermission('calendar', 'edit')
  async updateMeeting({ id, ...changes }: z.infer<typeof updateMeeting>) {
    return toText(await this.calendar.update(id, changes));
  }

  @Tool({
    name: 'crear_llamada',
    title: 'Registrar una llamada',
    description:
      'Registra una llamada que ya se hizo, normalmente ligada a un registro. No marca a nadie.',
    inputSchema: createCall,
    ...CREATE,
  })
  @RequirePermission('calls', 'edit')
  async createCall(input: z.infer<typeof createCall>) {
    return toText(await this.calls.create(input));
  }

  @Tool({
    name: 'editar_llamada',
    title: 'Editar una llamada',
    description: `Corrige una llamada registrada. ${KEEP}`,
    inputSchema: updateCall,
    ...EDIT,
  })
  @RequirePermission('calls', 'edit')
  async updateCall({ id, ...changes }: z.infer<typeof updateCall>) {
    return toText(await this.calls.update(id, changes));
  }

  @Tool({
    name: 'crear_nota',
    title: 'Crear una nota',
    description: 'Deja una nota, normalmente ligada a un registro.',
    inputSchema: createNote,
    ...CREATE,
  })
  @RequirePermission('notes', 'edit')
  async createNote(input: z.infer<typeof createNote>) {
    return toText(await this.notes.create(input));
  }

  @Tool({
    name: 'editar_nota',
    title: 'Editar una nota',
    description: `Cambia una nota. ${KEEP}`,
    inputSchema: updateNote,
    ...EDIT,
  })
  @RequirePermission('notes', 'edit')
  async updateNote({ id, ...changes }: z.infer<typeof updateNote>) {
    return toText(await this.notes.update(id, changes));
  }
}
