import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import { withAuditUsers } from '../common/database/query.helpers.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { quotePdf } from '../quotes/quote-pdf.js';
import {
  CreateQuoteTemplateDto,
  QuoteDesignDto,
  UpdateQuoteTemplateDto,
} from './dto/quote-template.dto.js';
import { sampleQuote } from './sample-quote.js';
import {
  DEFAULT_DESIGN,
  QuoteTemplate,
  type QuoteDesign,
} from './quote-template.entity.js';

/** Completa con el diseño básico. En un DTO, lo que no se envió llega como `undefined`. */
const withDefaults = <T extends QuoteDesignDto>(dto: T) => ({
  ...DEFAULT_DESIGN,
  ...(Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  ) as T & Partial<QuoteDesign>),
});

@Injectable()
export class QuoteTemplatesService {
  constructor(
    @InjectRepository(QuoteTemplate)
    private readonly repo: Repository<QuoteTemplate>,
    private readonly auth: AuthenticationContext,
    private readonly organizations: OrganizationsService,
  ) {}

  /** Para elegir una: sin el diseño ni la firma. La predeterminada va primero. */
  findAll() {
    return this.repo.find({
      select: { id: true, name: true, isDefault: true, updatedAt: true },
      where: { organizationId: this.auth.requireUser().organizationId },
      order: { isDefault: 'DESC', name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<QuoteTemplate> {
    const template = await withAuditUsers(
      this.repo.createQueryBuilder('template'),
      'template',
    )
      .addSelect(['template.logo', 'template.signature'])
      .where('template.id = :id AND template.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!template) throw new NotFoundException('Plantilla no encontrada');
    return template;
  }

  /** La primera plantilla queda como predeterminada. */
  async create(dto: CreateQuoteTemplateDto) {
    const me = this.auth.requireUser();
    const { organizationId } = me;
    const id = await this.repo.manager.transaction(async (manager) => {
      const isDefault =
        dto.isDefault ??
        !(await manager.existsBy(QuoteTemplate, { organizationId }));
      if (isDefault) await this.clearDefault(manager);
      const template = await manager.save(
        manager.create(QuoteTemplate, {
          ...withDefaults(dto),
          isDefault,
          organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      );
      return template.id;
    });
    return this.findOne(id);
  }

  async update(id: string, dto: UpdateQuoteTemplateDto) {
    const me = this.auth.requireUser();
    await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      if (dto.isDefault) await this.clearDefault(manager);
      await manager.update(
        QuoteTemplate,
        { id, organizationId: me.organizationId },
        { ...dto, updatedById: me.id },
      );
    });
    return this.findOne(id);
  }

  /** Si era la predeterminada, pasa a serlo la más antigua de las que quedan. */
  async remove(id: string) {
    const { organizationId, isDefault } = await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      await manager.delete(QuoteTemplate, { id, organizationId });
      if (!isDefault) return;
      const next = await manager.findOne(QuoteTemplate, {
        where: { organizationId },
        order: { createdAt: 'ASC' },
      });
      if (next)
        await manager.update(
          QuoteTemplate,
          { id: next.id },
          { isDefault: true },
        );
    });
  }

  /** PDF de ejemplo con el diseño que se está armando, sin guardarlo. */
  async preview(dto: QuoteDesignDto) {
    const organization = await this.organizations.findCurrentWithLogo();
    const design = withDefaults(dto);
    return quotePdf(
      sampleQuote(this.auth.requireUser().name),
      organization,
      design,
    );
  }

  /** Diseño de la plantilla elegida; sin elegir, el de la predeterminada o el básico. */
  async designFor(id?: string): Promise<QuoteDesign> {
    if (id) return this.findOne(id);
    const template = await this.repo.findOneBy({
      organizationId: this.auth.requireUser().organizationId,
      isDefault: true,
    });
    return template ? this.findOne(template.id) : DEFAULT_DESIGN;
  }

  private clearDefault(manager: EntityManager) {
    const { organizationId } = this.auth.requireUser();
    return manager.update(
      QuoteTemplate,
      { organizationId, isDefault: true },
      { isDefault: false },
    );
  }
}
