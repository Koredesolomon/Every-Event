import { brandingSchema, readableOn } from '@everyevent/shared';
import type { Brand } from './mail.service.js';

/** The organiser's look for an event, as the email template wants it. */
export function eventBrand(event: { branding: unknown; hostedBy: string }, orgName: string): Brand {
  const b = brandingSchema.parse(event.branding ?? {});
  const custom = b.mode !== 'default';
  const main = custom ? b.main : '#0f5c5c';
  const name = event.hostedBy || orgName;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || 'EE';
  return { name, main, accent: custom ? b.accent : '#c7db5a', on: readableOn(main).text, initials, org: true };
}
