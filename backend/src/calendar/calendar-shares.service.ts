import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { In, Repository } from 'typeorm';
import { User } from '../users/user.entity.js';
import { CalendarShare } from './calendar-share.entity.js';

/** Con quién comparte cada usuario su calendario. */
@Injectable()
export class CalendarSharesService {
  constructor(
    @InjectRepository(CalendarShare)
    private readonly repo: Repository<CalendarShare>,
    private readonly auth: AuthenticationContext,
  ) {}

  async find() {
    const me = this.auth.requireUser();
    const [sharedWith, sharedWithMe] = await Promise.all([
      this.usersOf('sharedWith', { ownerId: me.id }),
      this.usersOf('owner', { sharedWithId: me.id }),
    ]);
    return { sharedWith, sharedWithMe };
  }

  /** Usuarios cuyos calendarios puedo ver, además del mío. */
  async ownersSharedWithMe(): Promise<string[]> {
    const { id } = this.auth.requireUser();
    const owners = await this.usersOf('owner', { sharedWithId: id });
    return owners.map((u) => u.id);
  }

  async replace(userIds: string[]) {
    const me = this.auth.requireUser();
    const found = await this.repo.manager.countBy(User, {
      id: In(userIds),
      organizationId: me.organizationId,
      isActive: true,
      type: 'standard',
    });
    if (found !== userIds.length || userIds.includes(me.id))
      throw new BadRequestException(
        'Alguno de los usuarios elegidos no existe o está inactivo',
      );
    await this.repo.manager.transaction(async (manager) => {
      await manager.delete(CalendarShare, { ownerId: me.id });
      await manager.insert(
        CalendarShare,
        userIds.map((sharedWithId) => ({
          organizationId: me.organizationId,
          ownerId: me.id,
          sharedWithId,
        })),
      );
    });
    return this.find();
  }

  private async usersOf(
    relation: 'owner' | 'sharedWith',
    where: { ownerId: string } | { sharedWithId: string },
  ): Promise<{ id: string; name: string }[]> {
    const shares = await this.repo.find({
      select: { id: true, [relation]: { id: true, name: true } },
      relations: { [relation]: true },
      where: { ...where, [relation]: { isActive: true } },
      order: { [relation]: { name: 'ASC' } },
    });
    return shares.map((s) => s[relation]!);
  }
}
