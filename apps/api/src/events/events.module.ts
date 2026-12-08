import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CommunicationsModule } from '../communications/communications.module.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({ imports: [AuthModule, CommunicationsModule], controllers: [EventsController], providers: [EventsService] })
export class EventsModule {}
