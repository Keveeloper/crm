import { Body, Controller, Get, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminOnly } from '../common/permissions/require-permission.decorator.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { OrganizationsService } from './organizations.service.js';

@ApiTags('Organización')
@ApiBearerAuth()
@Controller('organization')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Get()
  @Can.Anyone()
  findCurrent() {
    return this.organizations.findCurrentWithLogo();
  }

  @Patch()
  @AdminOnly()
  update(@Body() dto: UpdateOrganizationDto) {
    return this.organizations.updateCurrent(dto);
  }
}
