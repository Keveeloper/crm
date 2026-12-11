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

  async updateCurrent(dto: UpdateOrganizationDto) {
    const organization = await this.findCurrent();
    await this.repo.update({ id: organization.id }, dto);
    return this.findCurrent();
  }
}
