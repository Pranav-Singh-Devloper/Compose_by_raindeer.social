CREATE TABLE IF NOT EXISTS "auditLog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"action" text NOT NULL,
	"meta" jsonb,
	"createdAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "linkedinConnections" (
	"userId" uuid PRIMARY KEY NOT NULL,
	"personUrn" text NOT NULL,
	"accessTokenEnc" "bytea" NOT NULL,
	"refreshTokenEnc" "bytea",
	"tokenExpiresAt" timestamp with time zone NOT NULL,
	"scopes" text[] NOT NULL,
	"updatedAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"bodyRaw" text DEFAULT '' NOT NULL,
	"bodyFormatted" text DEFAULT '' NOT NULL,
	"firstComment" text,
	"framework" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"scheduledAt" timestamp with time zone,
	"publishedAt" timestamp with time zone,
	"liPostUrn" text,
	"qstashMessageId" text,
	"failReason" text,
	"commentFailed" boolean DEFAULT false,
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "styleProfiles" (
	"userId" uuid PRIMARY KEY NOT NULL,
	"samples" jsonb NOT NULL,
	"derived" jsonb,
	"updatedAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"liSub" text NOT NULL,
	"name" text,
	"avatarUrl" text,
	"email" text,
	"tz" text DEFAULT 'UTC' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now(),
	CONSTRAINT "users_liSub_unique" UNIQUE("liSub")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "auditLog" ADD CONSTRAINT "auditLog_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "linkedinConnections" ADD CONSTRAINT "linkedinConnections_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "posts" ADD CONSTRAINT "posts_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "styleProfiles" ADD CONSTRAINT "styleProfiles_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
