CREATE TABLE "fives"."five_s_action_audit_logs" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"action_id" varchar(64) NOT NULL,
	"event_type" varchar(40) NOT NULL,
	"from_status" varchar(40),
	"to_status" varchar(40),
	"changed_by_user_id" varchar(64),
	"changed_by" varchar(200) NOT NULL,
	"changed_by_role" varchar(50) NOT NULL,
	"changes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_priority_slas" (
	"priority" varchar(20) PRIMARY KEY NOT NULL,
	"sla_days" integer NOT NULL,
	"escalation_days" integer DEFAULT 1 NOT NULL,
	"description" varchar(200) DEFAULT '' NOT NULL,
	"updated_by_user_id" varchar(64),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD COLUMN "sla_due_days" integer DEFAULT 7 NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD COLUMN "in_progress_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD COLUMN "verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD COLUMN "verification_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_action_audit_logs" ADD CONSTRAINT "five_s_action_audit_logs_action_id_five_s_actions_id_fk" FOREIGN KEY ("action_id") REFERENCES "fives"."five_s_actions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_action_audit_logs" ADD CONSTRAINT "five_s_action_audit_logs_changed_by_user_id_users_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_priority_slas" ADD CONSTRAINT "five_s_priority_slas_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "five_s_action_audit_logs_action_idx" ON "fives"."five_s_action_audit_logs" USING btree ("action_id","changed_at");--> statement-breakpoint
CREATE INDEX "five_s_actions_target_status_idx" ON "fives"."five_s_actions" USING btree ("target_date","status");