CREATE TABLE "fives"."checklist_template" (
	"id" varchar(32) PRIMARY KEY NOT NULL,
	"sort_order" integer NOT NULL,
	"pillar" varchar(40) NOT NULL,
	"checkpoint" varchar(200) NOT NULL,
	"criteria" text NOT NULL,
	"standard" text NOT NULL,
	"weight" real DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"updated_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_capa_rules" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"score_value" integer NOT NULL,
	"pillar" varchar(16),
	"priority" varchar(20) NOT NULL,
	"due_days" integer NOT NULL,
	"default_assignee_role" "fives"."user_role" DEFAULT 'Area Leader' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"updated_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD COLUMN "audit_item_id" varchar(96);--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD COLUMN "checkpoint_id" varchar(32);--> statement-breakpoint
ALTER TABLE "fives"."five_s_audit_checklist_items" ADD COLUMN "template_id" varchar(32);--> statement-breakpoint
ALTER TABLE "fives"."five_s_audit_checklist_items" ADD COLUMN "weight" real DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "review_status" varchar(30) DEFAULT 'Submitted' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "is_locked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "reviewed_by_user_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "reviewed_by" varchar(200) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "locked_by_user_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "locked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD COLUMN "review_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."checklist_template" ADD CONSTRAINT "checklist_template_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_capa_rules" ADD CONSTRAINT "five_s_capa_rules_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "checklist_template_pillar_idx" ON "fives"."checklist_template" USING btree ("pillar");--> statement-breakpoint
CREATE INDEX "checklist_template_active_sort_idx" ON "fives"."checklist_template" USING btree ("is_active","sort_order");--> statement-breakpoint
CREATE INDEX "five_s_capa_rules_score_pillar_idx" ON "fives"."five_s_capa_rules" USING btree ("is_active","score_value","pillar");--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_audit_item_id_five_s_audit_checklist_items_id_fk" FOREIGN KEY ("audit_item_id") REFERENCES "fives"."five_s_audit_checklist_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audit_checklist_items" ADD CONSTRAINT "five_s_audit_checklist_items_template_id_checklist_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "fives"."checklist_template"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_locked_by_user_id_users_id_fk" FOREIGN KEY ("locked_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "five_s_actions_audit_idx" ON "fives"."five_s_actions" USING btree ("audit_id");--> statement-breakpoint
CREATE INDEX "five_s_checklist_template_idx" ON "fives"."five_s_audit_checklist_items" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "five_s_audits_plant_idx" ON "fives"."five_s_audits" USING btree ("plant_id");--> statement-breakpoint
CREATE INDEX "five_s_audits_grade_idx" ON "fives"."five_s_audits" USING btree ("grade");--> statement-breakpoint
CREATE INDEX "five_s_audits_auditor_idx" ON "fives"."five_s_audits" USING btree ("auditor_user_id");--> statement-breakpoint
CREATE INDEX "five_s_audits_locked_idx" ON "fives"."five_s_audits" USING btree ("is_locked");