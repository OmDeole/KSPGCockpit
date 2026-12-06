CREATE TABLE "fives"."gemba_signoff" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"signoff_no" varchar(32) NOT NULL,
	"signoff_date" varchar(20) NOT NULL,
	"shift" varchar(40) NOT NULL,
	"plant_id" varchar(64),
	"zone_id" varchar(64),
	"area_id" varchar(64),
	"zone_name" varchar(200) DEFAULT '' NOT NULL,
	"area_name" varchar(200) DEFAULT '' NOT NULL,
	"operator_user_id" varchar(64),
	"operator_name" varchar(200) NOT NULL,
	"items_checked" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"all_items_checked" boolean DEFAULT false NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"status" varchar(40) DEFAULT 'Pending Co-Sign' NOT NULL,
	"signed_off_at" timestamp with time zone DEFAULT now() NOT NULL,
	"supervisor_user_id" varchar(64),
	"supervisor_name" varchar(200) DEFAULT '' NOT NULL,
	"supervisor_cosigned_at" timestamp with time zone,
	"supervisor_notes" text DEFAULT '' NOT NULL,
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."gemba_template" (
	"id" varchar(32) PRIMARY KEY NOT NULL,
	"sort_order" integer NOT NULL,
	"pillar" varchar(32) DEFAULT '3S-Shine' NOT NULL,
	"task" varchar(200) NOT NULL,
	"detail" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"updated_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "in_progress_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "eliminated_date" varchar(20) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "verified_by_user_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "verification_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "escalated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "escalated_by_user_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "escalation_type" varchar(20) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "linked_capa_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD COLUMN "linked_kaizen_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."gemba_signoff" ADD CONSTRAINT "gemba_signoff_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."gemba_signoff" ADD CONSTRAINT "gemba_signoff_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."gemba_signoff" ADD CONSTRAINT "gemba_signoff_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."gemba_signoff" ADD CONSTRAINT "gemba_signoff_operator_user_id_users_id_fk" FOREIGN KEY ("operator_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."gemba_signoff" ADD CONSTRAINT "gemba_signoff_supervisor_user_id_users_id_fk" FOREIGN KEY ("supervisor_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."gemba_signoff" ADD CONSTRAINT "gemba_signoff_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."gemba_template" ADD CONSTRAINT "gemba_template_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "gemba_signoff_no_uidx" ON "fives"."gemba_signoff" USING btree ("signoff_no");--> statement-breakpoint
CREATE INDEX "gemba_signoff_date_zone_shift_idx" ON "fives"."gemba_signoff" USING btree ("signoff_date","zone_id","shift");--> statement-breakpoint
CREATE INDEX "gemba_signoff_status_idx" ON "fives"."gemba_signoff" USING btree ("status");--> statement-breakpoint
CREATE INDEX "gemba_template_active_sort_idx" ON "fives"."gemba_template" USING btree ("is_active","sort_order");--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_verified_by_user_id_users_id_fk" FOREIGN KEY ("verified_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_escalated_by_user_id_users_id_fk" FOREIGN KEY ("escalated_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_linked_capa_id_five_s_actions_id_fk" FOREIGN KEY ("linked_capa_id") REFERENCES "fives"."five_s_actions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_linked_kaizen_id_kaizens_id_fk" FOREIGN KEY ("linked_kaizen_id") REFERENCES "fives"."kaizens"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "five_s_soc_logs_target_status_idx" ON "fives"."five_s_soc_logs" USING btree ("target_date","status");