import { BadRequestException, Body, Controller, HttpCode, HttpException, HttpStatus, Post } from '@nestjs/common';
import { contactSchema } from '@everyevent/shared';
import { MailService } from './mail/mail.service.js';

const GAP_MS = 60 * 1000;

@Controller('contact')
export class ContactController {
  /** Last message time per sender, so the form cannot be used to flood the support inbox. */
  private readonly lastSent = new Map<string, number>();

  constructor(private readonly mail: MailService) {}

  @Post()
  @HttpCode(204)
  async send(@Body() body: unknown) {
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0] ?? 'form')] ??= issue.message;
      throw new BadRequestException({ message: 'Check the highlighted fields.', fieldErrors });
    }
    const { name, email, message } = parsed.data;
    const last = this.lastSent.get(email);
    if (last && Date.now() - last < GAP_MS) {
      throw new HttpException({ message: 'You just sent a message. Wait a minute before sending another.' }, HttpStatus.TOO_MANY_REQUESTS);
    }
    const sent = await this.mail.sendContact({ name, email }, message);
    if (!sent) {
      throw new HttpException({ message: 'We could not send your message. Please try again in a moment.' }, HttpStatus.BAD_GATEWAY);
    }
    this.lastSent.set(email, Date.now());
  }
}
