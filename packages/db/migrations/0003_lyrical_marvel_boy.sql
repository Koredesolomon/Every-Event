ALTER TABLE "organisations" ADD COLUMN "payment" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "reference" text;