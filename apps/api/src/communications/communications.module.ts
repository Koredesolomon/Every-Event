import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CommunicationsController } from './communications.controller.js';
import { CommunicationsService } from './communications.service.js';

@Module({ imports: [AuthModule], controllers: [CommunicationsController], providers: [CommunicationsService], exports: [CommunicationsService] })
export class CommunicationsModule {}
