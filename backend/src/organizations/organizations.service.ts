import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { Organization } from './organization.entity.js';

const SEQUENCES = {
  quote: { column: 'lastQuoteNumber', prefix: 'COT' },
  case: { column: 'lastCaseNumber', prefix: 'CAS' },
} as const;

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly repo: Repository<Organization>,
    private readonly auth: AuthenticationContext,
  ) {}

  /** Usado al registrarse; recibe el manager de la transacción del registro. */
  create(manager: EntityManager, name: string) {
    return manager.save(manager.create(Organization, { name }));
  }

  async findCurrent() {
    const organization = await this.repo.findOneBy({
      id: this.auth.requireUser().organizationId,
    });
    if (!organization) throw new NotFoundException();
    return organization;
  }

  async findCurrentWithLogo() {
    const organization = await this.repo
      .createQueryBuilder('organization')
      .addSelect('organization.logo')
      .where('organization.id = :id', {
        id: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!organization) throw new NotFoundException();
    return organization;
  }

  async updateCurrent(dto: UpdateOrganizationDto) {
    const organization = await this.findCurrent();
    await this.repo.update({ id: organization.id }, dto);
    return this.findCurrentWithLogo();
  }

  /**
   * Siguiente número de cotización (COT-0001) o de caso (CAS-0001). El incremento bloquea la fila
   * de la organización hasta que termine la transacción: nunca se repite un número.
   */
  async nextNumber(manager: EntityManager, kind: keyof typeof SEQUENCES) {
    const id = this.auth.requireUser().organizationId;
    const { column, prefix } = SEQUENCES[kind];
    await manager.increment(Organization, { id }, column, 1);
    const organization = await manager.findOneOrFail(Organization, {
      select: { id: true, [column]: true },
      where: { id },
    });
    return `${prefix}-${String(organization[column]).padStart(4, '0')}`;
  }
}
