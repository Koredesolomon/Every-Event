import { z } from 'zod';
import { HEADING_FONTS } from './events.js';

export const orgProfileSchema = z.object({
  name: z.string().trim().min(1, 'Enter the organisation name.').max(160),
  contactEmail: z.string().trim().max(200).refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Enter an email, like name@church.org.'),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(300),
});
export type OrgProfile = z.infer<typeof orgProfileSchema>;

export type OrgUnitKind = 'district' | 'zone' | 'church';

export type OrgUnit = {
  id: string;
  kind: OrgUnitKind;
  name: string;
  parentId: string | null;
  /** For a church: people registered under it. For higher levels: the people in everything below. */
  people: number;
};

export const orgUnitCreateSchema = z.object({
  kind: z.enum(['district', 'zone', 'church']),
  name: z.string().trim().min(1, 'Enter a name.').max(120),
  parentId: z.string().uuid().nullable().default(null),
});

export const orgUnitRenameSchema = z.object({ name: z.string().trim().min(1, 'Enter a name.').max(120) });

/** One line of an import: a church with its zone and district. District and zone may be blank. */
export const orgImportSchema = z.object({
  rows: z
    .array(z.object({ district: z.string().trim().max(120), zone: z.string().trim().max(120), church: z.string().trim().min(1).max(120) }))
    .min(1, 'Add at least one church.')
    .max(2000),
});

/** What the public registration form picks from. */
export type PublicChurch = { id: string; name: string; zone: string; district: string };

const hexColour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #0f5c5c.');
/** The organisation's default look. An event can choose to use it. */
export const brandKitSchema = z.object({
  main: hexColour,
  accent: hexColour,
  headingFont: z.enum(HEADING_FONTS),
});
export type BrandKit = z.infer<typeof brandKitSchema>;
export const DEFAULT_BRAND_KIT: BrandKit = { main: '#0f5c5c', accent: '#c7db5a', headingFont: 'Fraunces' };
