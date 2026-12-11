import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { Organization } from './organization.entity.js';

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
   * Siguiente número de cotización (COT-0001). El incremento bloquea la fila de la
   * organización hasta que termine la transacción: dos cotizaciones nunca quedan con el mismo número.
   */
  async nextQuoteNumber(manager: EntityManager) {
    const id = this.auth.requireUser().organizationId;
    await manager.increment(Organization, { id }, 'lastQuoteNumber', 1);
    const { lastQuoteNumber } = await manager.findOneOrFail(Organization, {
      select: { id: true, lastQuoteNumber: true },
      where: { id },
    });
    return `COT-${String(lastQuoteNumber).padStart(4, '0')}`;
  }
}
