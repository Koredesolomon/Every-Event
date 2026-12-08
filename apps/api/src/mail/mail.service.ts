import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';

export type Brand = { name: string; main: string; accent: string; on: string; initials: string; org: boolean };

/** The look of EveryEvent's own emails. Attendee emails use the organiser's brand instead. */
export const defaultBrand: Brand = { name: 'EveryEvent', main: '#0f5c5c', accent: '#c7db5a', on: '#ffffff', initials: 'EE', org: false };

type Message = {
  to: string;
  subject: string;
  text: string;
  button: { label: string; url: string };
  intro: string;
  outro: string;
  /** Extra paragraphs between the intro and the button, for longer messages. */
  paragraphs?: string[];
  brand?: Brand;
};

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Plain, table-free email in the sender's colours. Every email also carries the link as text. */
function render(m: Message) {
  const b = m.brand ?? defaultBrand;
  const extra = (m.paragraphs ?? []).map((p) => `<p style="font-size:16px;line-height:24px;margin:0 0 16px;white-space:pre-line">${escape(p)}</p>`).join('');
  const footer = b.org
    ? `Sent by ${escape(b.name)} via EveryEvent. You are receiving this because you registered for an event.`
    : 'EveryEvent. You get this email because you have an EveryEvent account.';
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#e9f1f1;font-family:Figtree,Arial,sans-serif;color:#0f1f1f">
<div style="padding:24px 4%"><div style="background:#ffffff;border:1px solid #d3dede;border-radius:10px;overflow:hidden">
<div style="background:${b.main};color:${b.on};padding:18px 28px;font-weight:600;font-size:18px"><span style="display:inline-block;width:36px;height:36px;border-radius:18px;background:#ffffff;color:${b.main};text-align:center;line-height:36px;font-size:13px;margin-right:12px;vertical-align:middle">${escape(b.initials)}</span><span style="vertical-align:middle">${escape(b.name)}</span></div>
<div style="height:5px;background:${b.accent}"></div>
<div style="padding:28px">
<p style="font-size:16px;line-height:24px;margin:0 0 20px">${escape(m.intro)}</p>${extra}
<p style="margin:8px 0 24px"><a href="${escape(m.button.url)}" style="display:inline-block;background:${b.main};color:${b.on};text-decoration:none;font-weight:600;padding:14px 28px;border-radius:10px">${escape(m.button.label)}</a></p>
<p style="font-size:14px;line-height:20px;color:#4a6060;margin:0 0 8px;white-space:pre-line">${escape(m.outro)}</p>
<p style="font-size:14px;line-height:20px;color:#4a6060;margin:0;word-break:break-all">Or paste this link into your browser: ${escape(m.button.url)}</p>
</div>
<div style="padding:16px 28px;border-top:1px solid #d3dede;background:#f7fafa;font-size:12px;line-height:18px;color:#4a6060">${footer}</div>
</div></div></body></html>`;
  const text = [m.intro, ...(m.paragraphs ?? []), `${m.button.label}: ${m.button.url}`, m.outro, footer].join('\n\n') + '\n';
  return { html, text };
}

@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  private readonly transport: Transporter = createTransport(process.env.SMTP_URL ?? 'smtp://localhost:1025');
  private readonly from = process.env.MAIL_FROM ?? 'EveryEvent <hello@everyevent.local>';
  private readonly webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';

  sendVerification(to: string, name: string, token: string) {
    return this.send({
      to,
      subject: 'Confirm your email for EveryEvent',
      intro: `Hello ${name}, welcome to EveryEvent. Confirm your email so we know it is really you.`,
      button: { label: 'Confirm my email', url: `${this.webOrigin}/verify-email?token=${token}` },
      outro: 'This link works for 24 hours. If you did not create an account, you can ignore this email.',
      text: '',
    });
  }

  sendPasswordReset(to: string, name: string, token: string) {
    return this.send({
      to,
      subject: 'Reset your EveryEvent password',
      intro: `Hello ${name}, someone asked to reset the password for this account. If that was you, choose a new one.`,
      button: { label: 'Choose a new password', url: `${this.webOrigin}/reset-password?token=${token}` },
      outro: 'This link works for 1 hour. If you did not ask for this, ignore this email and your password stays the same.',
      text: '',
    });
  }

  sendTickets(to: string, o: { name: string; eventTitle: string; when: string; tickets: { name: string; code: string }[]; paid: boolean; reference: string | null; brand?: Brand }) {
    const webOrigin = this.webOrigin;
    const lines = o.tickets.map((t) => `${t.name}: ${webOrigin}/t/${t.code}`).join('\n');
    const first = o.tickets[0]!;
    return this.send({
      to,
      subject: o.paid ? `Your registration for ${o.eventTitle}` : `Your ticket for ${o.eventTitle}`,
      intro: o.paid
        ? `Hello ${o.name}, you registered for ${o.eventTitle} (${o.when}). Your ticket is issued once the church confirms your bank transfer${o.reference ? `. Put ${o.reference} in the transfer note` : ''}.`
        : `Hello ${o.name}, you are registered for ${o.eventTitle} (${o.when}). Show the QR code on your ticket at the door.`,
      button: { label: o.tickets.length > 1 ? 'See the tickets' : 'Open my ticket', url: `${webOrigin}/t/${first.code}` },
      outro: o.tickets.length > 1 ? lines : 'Keep this email so you can find your ticket again.',
      text: '',
      brand: o.brand,
    });
  }

  sendInvite(to: string, o: { inviter: string; organisation: string; role: string; summary: string; events: string; token: string }) {
    return this.send({
      to,
      subject: `${o.inviter} invited you to ${o.organisation} on EveryEvent`,
      intro: `${o.inviter} invited you to join ${o.organisation} on EveryEvent. Your role: ${o.role}${o.events ? ` (${o.events})` : ''}. ${o.summary}`,
      button: { label: 'Accept invite', url: `${this.webOrigin}/accept-invite?token=${o.token}` },
      outro: 'Not expecting this? You can ignore it. The invite expires in 7 days.',
      text: '',
    });
  }

  /** A message from an organiser to one attendee. The ticket link is added for them. */
  sendEventMessage(to: string, o: { subject: string; greetingName: string; body: string; eventTitle: string; ticketCode?: string; brand: Brand }) {
    return this.send({
      to,
      subject: o.subject,
      intro: `Hello ${o.greetingName},`,
      paragraphs: [o.body],
      button: o.ticketCode ? { label: 'View my ticket', url: `${this.webOrigin}/t/${o.ticketCode}` } : { label: 'Find my ticket', url: `${this.webOrigin}/find-my-ticket` },
      outro: o.eventTitle,
      text: '',
      brand: o.brand,
    });
  }

  sendEventCancelled(to: string, o: { name: string; eventTitle: string; paid: boolean; brand: Brand }) {
    return this.send({
      to,
      subject: `${o.eventTitle} has been cancelled`,
      intro: `Hello ${o.name}, we're sorry. ${o.brand.name} has cancelled ${o.eventTitle}. Your ticket will no longer work.`,
      paragraphs: o.paid ? [`Your refund: if you paid by bank transfer, ${o.brand.name} will arrange it with you directly. Reply to this email or contact them if you have not heard soon.`] : [],
      button: { label: 'See the event', url: `${this.webOrigin}/find-my-ticket` },
      outro: 'Thank you for understanding.',
      text: '',
      brand: o.brand,
    });
  }

  sendWelcome(to: string, o: { name: string; organisation: string }) {
    return this.send({
      to,
      subject: `Welcome to EveryEvent, ${o.name.split(/\s+/)[0]}`,
      intro: `You're ready to run ${o.organisation}'s events: registration, payment, QR tickets, check-in and the attendance report, all in one place.`,
      paragraphs: ['1. Create your event (about 15 minutes)\n2. Share the link or QR poster\n3. Check people in on the day'],
      button: { label: 'Create your first event', url: `${this.webOrigin}/events/new` },
      outro: 'Questions? Reply to this email or use the contact page.',
      text: '',
    });
  }

  sendFindTicket(to: string, tickets: { name: string; event: string; code: string }[]) {
    const first = tickets[0]!;
    return this.send({
      to,
      subject: 'Your EveryEvent tickets',
      intro: `Here ${tickets.length === 1 ? 'is the ticket' : 'are the tickets'} registered with this email.`,
      button: { label: 'Open my ticket', url: `${this.webOrigin}/t/${first.code}` },
      outro: tickets.map((t) => `${t.event}, ${t.name}: ${this.webOrigin}/t/${t.code}`).join('\n'),
      text: '',
    });
  }

  /** A message from the contact form, sent to the support inbox. Replying goes to the sender. */
  async sendContact(from: { name: string; email: string }, message: string) {
    const { html, text } = render({
      to: '',
      subject: '',
      intro: `${from.name} (${from.email}) wrote:`,
      button: { label: `Reply to ${from.name}`, url: `mailto:${from.email}` },
      outro: message,
      text: '',
    });
    try {
      await this.transport.sendMail({
        from: this.from,
        to: process.env.SUPPORT_EMAIL ?? 'support@everyevent.local',
        replyTo: `${from.name} <${from.email}>`,
        subject: `Contact form: ${from.name}`,
        html,
        text,
      });
      return true;
    } catch (error) {
      this.log.error(`Could not send the contact message from ${from.email}: ${(error as Error).message}`);
      return false;
    }
  }

  /** Never throws: a mail outage must not break sign-up. It is logged for follow-up. */
  private async send(m: Message) {
    const { html, text } = render(m);
    try {
      const address = this.from.replace(/^.*</, '').replace(/>.*$/, '').trim() || this.from;
      const from = m.brand?.org ? `${m.brand.name.replace(/[<>"]/g, '')} via EveryEvent <${address}>` : this.from;
      await this.transport.sendMail({ from, to: m.to, subject: m.subject, html, text });
    } catch (error) {
      this.log.error(`Could not send "${m.subject}" to ${m.to}: ${(error as Error).message}`);
    }
  }
}
