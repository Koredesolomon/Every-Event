import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CheckInController } from './checkin.controller.js';
import { CheckInService } from './checkin.service.js';

@Module({ imports: [AuthModule], controllers: [CheckInController], providers: [CheckInService] })
export class CheckInModule {}
