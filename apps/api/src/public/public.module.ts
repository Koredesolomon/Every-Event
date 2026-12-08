import { Module } from '@nestjs/common';
import { CouponsModule } from '../coupons/coupons.module.js';
import { OrganisationModule } from '../organisation/organisation.module.js';
import { PublicController } from './public.controller.js';
import { PublicService } from './public.service.js';

@Module({ imports: [OrganisationModule, CouponsModule], controllers: [PublicController], providers: [PublicService] })
export class PublicModule {}
