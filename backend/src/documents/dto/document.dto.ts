import {
  IsIn,
  IsString,
  IsUUID,
  IsUrl,
  Length,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import {
  DOCUMENT_STATUSES,
  DOCUMENT_TYPES,
  type DocumentStatus,
  type DocumentType,
} from '../document.entity.js';

export const DOCUMENT_PARENT_TYPES = ['leads', 'accounts'] as const;
export type DocumentParentType = (typeof DOCUMENT_PARENT_TYPES)[number];

export class CreateDocumentDto {
  @IsIn(DOCUMENT_PARENT_TYPES)
  parentType: DocumentParentType;

  @IsUUID()
  parentId: string;

  @IsString()
  @Length(1, 150)
  name: string;

  @IsIn(DOCUMENT_TYPES)
  type: DocumentType;

  /** Enlace del archivo en Google Drive. */
  @IsUrl()
  @MaxLength(500)
  url: string;

  @OptionalNotNull()
  @IsIn(DOCUMENT_STATUSES)
  status?: DocumentStatus;
}

export class UpdateDocumentDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 150)
  name?: string;

  @OptionalNotNull()
  @IsIn(DOCUMENT_TYPES)
  type?: DocumentType;

  @OptionalNotNull()
  @IsUrl()
  @MaxLength(500)
  url?: string;

  @OptionalNotNull()
  @IsIn(DOCUMENT_STATUSES)
  status?: DocumentStatus;
}

export class ListDocumentsQueryDto {
  @IsIn(DOCUMENT_PARENT_TYPES)
  parentType: DocumentParentType;

  @IsUUID()
  parentId: string;
}
