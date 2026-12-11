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
import { AccountsService } from './accounts.service.js';
import {
  AllowDuplicatesQueryDto,
  CreateAccountDto,
  ListAccountsQueryDto,
  UpdateAccountDto,
} from './dto/account.dto.js';

@ApiTags('Cuentas')
@ApiBearerAuth()
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @RequirePermission('accounts', 'view')
  findAll(@Query() query: ListAccountsQueryDto) {
    return this.accounts.findAll(query);
  }

  /** Para selectores: ?search=… devuelve id, nombre y NIT (máx. 20). */
  @Get('lookup')
  @RequirePermission('accounts', 'view')
  lookup(@Query('search') search?: string) {
    return this.accounts.lookup(search);
  }

  @Get(':id')
  @RequirePermission('accounts', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.accounts.findOne(id);
  }

  /** 409 con `duplicates` si ya existe una cuenta con el mismo NIT o nombre (salvo ?allowDuplicates=true). */
  @Post()
  @RequirePermission('accounts', 'edit')
  create(
    @Body() dto: CreateAccountDto,
    @Query() query: AllowDuplicatesQueryDto,
  ) {
    return this.accounts.create(dto, query.allowDuplicates);
  }

  @Patch(':id')
  @RequirePermission('accounts', 'edit')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAccountDto,
  ) {
    return this.accounts.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('accounts', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.accounts.remove(id);
  }
}
