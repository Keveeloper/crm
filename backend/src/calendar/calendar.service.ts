import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service.js';
import { Activity } from '../activities/activity.entity.js';
import { withAuditUsers } from '../common/database/query.helpers.js';
import {
  findRelatedNames,
  RELATED_TYPES,
} from '../common/database/related-record.js';
import { hasPermission } from '../common/permissions/permissions.js';
import { CalendarSharesService } from './calendar-shares.service.js';
import { CreateEventDto, UpdateEventDto } from './dto/calendar.dto.js';

const MAX_RANGE_DAYS = 100;

/** Evento o tarea en el calendario, con lo que el usuario puede hacer. */
export type CalendarItem = Activity & {
  relatedName: string | null;
  canEdit: boolean;
  /** Una tarea compartida puede ser de un registro que el usuario no ve. */
  canOpen: boolean;
};

/**
 * Calendario propio y los compartidos. Guardar y borrar pasa por ActivitiesService,
 * que aplica las mismas reglas que el panel "Actividad" de cada registro.
 */
@Injectable()
export class CalendarService {
  constructor(
    @InjectRepository(Activity) private readonly repo: Repository<Activity>,
    private readonly auth: AuthenticationContext,
    private readonly activities: ActivitiesService,
    private readonly shares: CalendarSharesService,
  ) {}

  /** Eventos que tocan el rango y tareas que vencen en él. */
  async findRange(from: Date, to: Date): Promise<CalendarItem[]> {
    const days = (to.getTime() - from.getTime()) / 86_400_000;
    if (days <= 0 || days > MAX_RANGE_DAYS)
      throw new BadRequestException(
        `El rango debe ser de máximo ${MAX_RANGE_DAYS} días`,
      );
    const items = await this.baseQuery()
      .andWhere('a.assignedToId = ANY(:owners)', {
        owners: await this.visibleOwners(),
      })
      .andWhere(
        `((a.type = 'meeting' AND a.dueAt < :to AND COALESCE(a.endAt, a.dueAt + interval '1 hour') > :from)
          OR (a.type = 'task' AND a.dueAt >= :from AND a.dueAt < :to))`,
        { from, to },
      )
      .orderBy('a.dueAt', 'ASC')
      .getMany();
    return this.toItems(items);
  }

  /** Un evento se ve si es mío, lo creé, me comparten ese calendario o puedo ver su registro. */
  async findOne(id: string): Promise<CalendarItem> {
    const me = this.auth.requireUser();
    const event = await withAuditUsers(this.baseQuery(), 'a')
      .andWhere(`a.id = :id AND a.type = 'meeting'`, { id })
      .andWhere(
        '(a.assignedToId = ANY(:owners) OR a.createdById = :me OR a.relatedType = ANY(:types))',
        {
          owners: await this.visibleOwners(),
          me: me.id,
          types: RELATED_TYPES.filter((type) =>
            hasPermission(me, type, 'view'),
          ),
        },
      )
      .getOne();
    if (!event) throw new NotFoundException('Evento no encontrado');
    return (await this.toItems([event]))[0];
  }

  create(dto: CreateEventDto) {
    if (!dto.assignedToId && this.auth.requireUser().type !== 'standard')
      throw new BadRequestException(
        'Envía assignedToId: de quién es el calendario',
      );
    return this.activities.create({ ...dto, type: 'meeting' });
  }

  async update(id: string, dto: UpdateEventDto) {
    await this.findOne(id);
    return this.activities.update(id, dto);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.activities.remove(id);
  }

  // ---------- Internos ----------

  private async visibleOwners() {
    return [
      this.auth.requireUser().id,
      ...(await this.shares.ownersSharedWithMe()),
    ];
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('a')
      .leftJoin('a.assignedTo', 'assignedTo')
      .addSelect(['assignedTo.id', 'assignedTo.name'])
      .where('a.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
  }

  /** Compartir el calendario no da acceso al CRM: el registro relacionado se oculta si no lo puede ver. */
  private async toItems(activities: Activity[]): Promise<CalendarItem[]> {
    const me = this.auth.requireUser();
    const names = await findRelatedNames(this.repo.manager, activities);
    return activities.map((a) => {
      const mine = a.assignedToId === me.id;
      const seesRecord =
        mine || !a.relatedType || hasPermission(me, a.relatedType, 'view');
      const module = a.type === 'task' ? 'tasks' : 'calendar';
      return {
        ...a,
        relatedType: seesRecord ? a.relatedType : null,
        relatedId: seesRecord ? a.relatedId : null,
        relatedName: seesRecord ? (names.get(a.relatedId ?? '') ?? null) : null,
        canEdit:
          hasPermission(me, module, 'edit') && this.activities.canEdit(a),
        canOpen:
          a.type === 'meeting' ||
          (seesRecord && hasPermission(me, 'tasks', 'view')),
      };
    });
  }
}
