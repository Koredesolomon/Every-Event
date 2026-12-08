import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ContactController } from './contact.controller.js';
import { EventsModule } from './events/events.module.js';
import { PublicModule } from './public/public.module.js';
import { OrganisationModule } from './organisation/organisation.module.js';
import { RegistrationsModule } from './registrations/registrations.module.js';
import { CheckInModule } from './checkin/checkin.module.js';
import { TeamModule } from './team/team.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { CommunicationsModule } from './communications/communications.module.js';
import { CouponsModule } from './coupons/coupons.module.js';
import { DbModule } from './db/db.module.js';
import { MailModule } from './mail/mail.module.js';

@Module({
  imports: [DbModule, MailModule, AuthModule, EventsModule, PublicModule, OrganisationModule, RegistrationsModule, CheckInModule, TeamModule, ReportsModule, CommunicationsModule, CouponsModule],
  controllers: [AppController, ContactController],
  providers: [AppService],
})
export class AppModule {}
