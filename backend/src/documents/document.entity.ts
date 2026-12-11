import { Column, Entity, Index } from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';

export const DOCUMENT_TYPES = [
  'rut',
  'chamber_of_commerce', // Cámara de comercio
  'legal_rep_id', // Cédula del representante legal
  'contract',
  'other',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** Documentos que debe tener (aprobados) un candidato antes de convertirse. */
export const REQUIRED_DOCUMENT_TYPES: DocumentType[] = [
  'rut',
  'chamber_of_commerce',
  'legal_rep_id',
];

export const DOCUMENT_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

/** Documento de un candidato o cuenta. El archivo vive en Google Drive; aquí solo el enlace. */
@Entity('documents')
@Index(['parentType', 'parentId'])
export class CrmDocument extends AuditedEntity {
  /** 'leads' o 'accounts'. */
  @Column({ type: 'varchar', length: 20 })
  parentType: 'leads' | 'accounts';

  @Column({ type: 'uuid' })
  parentId: string;

  @Column({ length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 30 })
  type: DocumentType;

  @Column({ length: 500 })
  url: string;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: DocumentStatus;
}
