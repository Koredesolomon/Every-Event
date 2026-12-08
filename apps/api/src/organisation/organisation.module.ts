import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { OrgUnitsService } from './org-units.service.js';
import { OrganisationController } from './organisation.controller.js';

@Module({ imports: [AuthModule], controllers: [OrganisationController], providers: [OrgUnitsService], exports: [OrgUnitsService] })
export class OrganisationModule {}
