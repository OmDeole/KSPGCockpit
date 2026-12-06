CREATE TABLE "fives"."five_s_notifications" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"event_type" varchar(60) NOT NULL,
	"entity_type" varchar(40) NOT NULL,
	"entity_id" varchar(64) DEFAULT '' NOT NULL,
	"entity_ref" varchar(64) DEFAULT '' NOT NULL,
	"severity" varchar(20) DEFAULT 'warning' NOT NULL,
	"title" varchar(250) NOT NULL,
	"message" text NOT NULL,
	"recipient_role" varchar(60) DEFAULT '' NOT NULL,
	"recipient_user_id" varchar(64),
	"delivery_channel" varchar(40) DEFAULT 'internal' NOT NULL,
	"delivery_status" varchar(30) DEFAULT 'Logged' NOT NULL,
	"webhook_url" varchar(500) DEFAULT '' NOT NULL,
	"response_status" integer,
	"error_message" text DEFAULT '' NOT NULL,
	"dedupe_key" varchar(140) NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"triggered_by" varchar(80) DEFAULT 'scheduler' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_standards" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"category" varchar(40) NOT NULL,
	"code" varchar(40) DEFAULT '' NOT NULL,
	"pillar" varchar(32) DEFAULT '' NOT NULL,
	"title" varchar(200) NOT NULL,
	"subtitle" varchar(200) DEFAULT '' NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"rule" text DEFAULT '' NOT NULL,
	"color_hex" varchar(32) DEFAULT '' NOT NULL,
	"visual_meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"sort_order" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fives"."five_s_notifications" ADD CONSTRAINT "five_s_notifications_recipient_user_id_users_id_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "five_s_notifications_dedupe_uidx" ON "fives"."five_s_notifications" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "five_s_notifications_event_idx" ON "fives"."five_s_notifications" USING btree ("event_type","created_at");--> statement-breakpoint
CREATE INDEX "five_s_notifications_entity_idx" ON "fives"."five_s_notifications" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "five_s_standards_category_sort_idx" ON "fives"."five_s_standards" USING btree ("category","sort_order");