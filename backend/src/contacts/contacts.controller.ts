import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { ContactsService } from './contacts.service.js';
import {
  CreateContactDto,
  ListContactsQueryDto,
  UpdateContactDto,
} from './dto/contact.dto.js';

@ApiTags('Contactos')
@ApiBearerAuth()
@Controller('contacts')
export class ContactsController {
  constructor(private readonly contacts: ContactsService) {}

  /** ?accountId=… para los contactos de una cuenta. */
  @Get()
  @RequirePermission('contacts', 'view')
  findAll(@Query() query: ListContactsQueryDto) {
    return this.contacts.findAll(query);
  }

  @Get(':id')
  @RequirePermission('contacts', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.contacts.findOne(id);
  }

  @Post()
  @RequirePermission('contacts', 'edit')
  create(@Body() dto: CreateContactDto) {
    return this.contacts.create(dto);
  }

  @Patch(':id')
  @RequirePermission('contacts', 'edit')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateContactDto,
  ) {
    return this.contacts.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('contacts', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.contacts.remove(id);
  }
}
