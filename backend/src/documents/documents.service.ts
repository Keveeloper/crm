import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import { assertRelatedExists } from '../common/database/related-record.js';
import { assertPermission } from '../common/permissions/assert-permission.js';
import {
  CrmDocument,
  REQUIRED_DOCUMENT_TYPES,
  type DocumentStatus,
} from './document.entity.js';
import {
  CreateDocumentDto,
  UpdateDocumentDto,
  type DocumentParentType,
} from './dto/document.dto.js';

export interface ChecklistItem {
  type: string;
  status: DocumentStatus | 'missing';
}

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(CrmDocument)
    private readonly repo: Repository<CrmDocument>,
    private readonly auth: AuthenticationContext,
  ) {}

  /** Documentos de un registro + el checklist de documentos obligatorios. */
  async findFor(parentType: DocumentParentType, parentId: string) {
    const me = this.auth.requireUser();
    assertPermission(me, parentType, 'view');
    const documents = await this.repo.find({
      where: { organizationId: me.organizationId, parentType, parentId },
      order: { createdAt: 'ASC' },
    });
    return { documents, checklist: this.checklistOf(documents) };
  }

  async create(dto: CreateDocumentDto) {
    const me = this.auth.requireUser();
    assertPermission(me, dto.parentType, 'edit');
    await assertRelatedExists(
      this.repo.manager,
      dto.parentType,
      dto.parentId,
      me.organizationId,
    );
    return this.repo.save(
      this.repo.create({
        ...dto,
        organizationId: me.organizationId,
        createdById: me.id,
        updatedById: me.id,
      }),
    );
  }

  async update(id: string, dto: UpdateDocumentDto) {
    const me = this.auth.requireUser();
    const document = await this.findOne(id);
    assertPermission(me, document.parentType, 'edit');
    await this.repo.update(
      { id, organizationId: me.organizationId },
      { ...dto, updatedById: me.id },
    );
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    const document = await this.findOne(id);
    assertPermission(me, document.parentType, 'edit');
    await this.repo.delete({ id, organizationId: me.organizationId });
  }

  /** Tipos obligatorios que todavía no tienen un documento aprobado. */
  async missingRequired(
    manager: EntityManager,
    parentType: DocumentParentType,
    parentId: string,
  ) {
    const documents = await manager.find(CrmDocument, {
      where: { parentType, parentId },
    });
    return this.checklistOf(documents)
      .filter((item) => item.status !== 'approved')
      .map((item) => item.type);
  }

  /** Mueve los documentos de un registro a otro (al convertir un candidato). */
  moveAll(manager: EntityManager, fromLeadId: string, toAccountId: string) {
    return manager.update(
      CrmDocument,
      { parentType: 'leads', parentId: fromLeadId },
      { parentType: 'accounts', parentId: toAccountId },
    );
  }

  removeFor(
    manager: EntityManager,
    parentType: DocumentParentType,
    parentId: string,
  ) {
    return manager.delete(CrmDocument, { parentType, parentId });
  }

  /** Por cada tipo obligatorio, el mejor estado entre sus documentos. */
  private checklistOf(documents: CrmDocument[]): ChecklistItem[] {
    const rank = { approved: 3, pending: 2, rejected: 1 };
    return REQUIRED_DOCUMENT_TYPES.map((type) => {
      const ofType = documents.filter((d) => d.type === type);
      if (!ofType.length) return { type, status: 'missing' as const };
      const best = ofType.reduce((a, b) =>
        rank[b.status] > rank[a.status] ? b : a,
      );
      return { type, status: best.status };
    });
  }

  private async findOne(id: string) {
    const document = await this.repo.findOneBy({
      id,
      organizationId: this.auth.requireUser().organizationId,
    });
    if (!document) throw new NotFoundException('Documento no encontrado');
    return document;
  }
}
