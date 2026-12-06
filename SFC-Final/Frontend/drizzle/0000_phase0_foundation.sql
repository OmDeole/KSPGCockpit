CREATE SCHEMA "fives";
--> statement-breakpoint
CREATE TYPE "fives"."user_role" AS ENUM('Operator', 'Auditor', 'Area Leader', '5S Champion', 'Plant Head');--> statement-breakpoint
CREATE TABLE "fives"."areas" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"plant_id" varchar(64) NOT NULL,
	"zone_id" varchar(64) NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(150) NOT NULL,
	"minifactory" varchar(64) DEFAULT '' NOT NULL,
	"owner_name" varchar(150) DEFAULT '' NOT NULL,
	"target_score_pct" integer DEFAULT 85 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_actions" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"action_no" varchar(32) NOT NULL,
	"audit_id" varchar(64),
	"pillar" varchar(10) NOT NULL,
	"finding_description" text NOT NULL,
	"root_cause" text DEFAULT '' NOT NULL,
	"corrective_action" text DEFAULT '' NOT NULL,
	"plant_id" varchar(64),
	"zone_id" varchar(64),
	"area_id" varchar(64),
	"area" varchar(200) NOT NULL,
	"assigned_to_user_id" varchar(64),
	"assigned_to" varchar(200) NOT NULL,
	"target_date" varchar(20) NOT NULL,
	"completed_date" varchar(20) DEFAULT '' NOT NULL,
	"verified_by_user_id" varchar(64),
	"status" varchar(40) NOT NULL,
	"priority" varchar(20) NOT NULL,
	"photo_before" varchar(500),
	"photo_after" varchar(500),
	"linked_kaizen_id" varchar(64) DEFAULT '' NOT NULL,
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "five_s_actions_photo_before_no_base64" CHECK ("fives"."five_s_actions"."photo_before" IS NULL OR ("fives"."five_s_actions"."photo_before" NOT LIKE 'data:%' AND "fives"."five_s_actions"."photo_before" NOT LIKE '%base64,%')),
	CONSTRAINT "five_s_actions_photo_after_no_base64" CHECK ("fives"."five_s_actions"."photo_after" IS NULL OR ("fives"."five_s_actions"."photo_after" NOT LIKE 'data:%' AND "fives"."five_s_actions"."photo_after" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_audit_checklist_items" (
	"id" varchar(96) PRIMARY KEY NOT NULL,
	"audit_id" varchar(64) NOT NULL,
	"checkpoint_id" varchar(32) NOT NULL,
	"sort_order" integer NOT NULL,
	"pillar" varchar(40) NOT NULL,
	"checkpoint" varchar(200) NOT NULL,
	"criteria" text NOT NULL,
	"standard" text NOT NULL,
	"score" integer NOT NULL,
	"finding_notes" text DEFAULT '' NOT NULL,
	"photo_url" varchar(500),
	CONSTRAINT "five_s_checklist_photo_no_base64" CHECK ("fives"."five_s_audit_checklist_items"."photo_url" IS NULL OR ("fives"."five_s_audit_checklist_items"."photo_url" NOT LIKE 'data:%' AND "fives"."five_s_audit_checklist_items"."photo_url" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_audits" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"audit_no" varchar(32) NOT NULL,
	"audit_date" varchar(20) NOT NULL,
	"plant_id" varchar(64),
	"zone_id" varchar(64),
	"area_id" varchar(64),
	"area" varchar(200) NOT NULL,
	"plant_zone" varchar(200) DEFAULT '' NOT NULL,
	"auditor_user_id" varchar(64),
	"auditor" varchar(200) NOT NULL,
	"shift" varchar(40) DEFAULT 'Shift 1' NOT NULL,
	"audit_type" varchar(80) DEFAULT 'Weekly Area Audit' NOT NULL,
	"sort_score" real NOT NULL,
	"set_in_order_score" real NOT NULL,
	"shine_score" real NOT NULL,
	"standardize_score" real NOT NULL,
	"sustain_score" real NOT NULL,
	"total_score" integer NOT NULL,
	"grade" varchar(10) NOT NULL,
	"status" varchar(40) NOT NULL,
	"remarks" text DEFAULT '' NOT NULL,
	"strengths" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"opportunities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"photo_before" varchar(500),
	"photo_after" varchar(500),
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "five_s_audits_photo_before_no_base64" CHECK ("fives"."five_s_audits"."photo_before" IS NULL OR ("fives"."five_s_audits"."photo_before" NOT LIKE 'data:%' AND "fives"."five_s_audits"."photo_before" NOT LIKE '%base64,%')),
	CONSTRAINT "five_s_audits_photo_after_no_base64" CHECK ("fives"."five_s_audits"."photo_after" IS NULL OR ("fives"."five_s_audits"."photo_after" NOT LIKE 'data:%' AND "fives"."five_s_audits"."photo_after" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_red_tags" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"tag_no" varchar(32) NOT NULL,
	"date_tagged" varchar(20) NOT NULL,
	"tagged_by_user_id" varchar(64),
	"tagged_by" varchar(200) NOT NULL,
	"item_description" text NOT NULL,
	"category" varchar(100) NOT NULL,
	"quantity" varchar(100) NOT NULL,
	"plant_id" varchar(64),
	"zone_id" varchar(64),
	"area_id" varchar(64),
	"area_found" varchar(200) NOT NULL,
	"reason" text NOT NULL,
	"estimated_value_inr" integer DEFAULT 0 NOT NULL,
	"action_recommended" varchar(150) NOT NULL,
	"disposition_deadline" varchar(20) NOT NULL,
	"disposition_approved_by" varchar(200) DEFAULT '' NOT NULL,
	"disposition_approved_by_user_id" varchar(64),
	"disposed_date" varchar(20) DEFAULT '' NOT NULL,
	"disposition_notes" text DEFAULT '' NOT NULL,
	"status" varchar(50) NOT NULL,
	"photo_url" varchar(500),
	"source_red_flag_no" varchar(64),
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "five_s_red_tags_photo_no_base64" CHECK ("fives"."five_s_red_tags"."photo_url" IS NULL OR ("fives"."five_s_red_tags"."photo_url" NOT LIKE 'data:%' AND "fives"."five_s_red_tags"."photo_url" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."five_s_soc_logs" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"soc_no" varchar(32) NOT NULL,
	"date_found" varchar(20) NOT NULL,
	"plant_id" varchar(64),
	"zone_id" varchar(64),
	"area_id" varchar(64),
	"machine_or_area" varchar(200) NOT NULL,
	"contaminant_type" varchar(80) NOT NULL,
	"source_description" text NOT NULL,
	"countermeasure_planned" text DEFAULT '' NOT NULL,
	"owner_user_id" varchar(64),
	"owner" varchar(200) NOT NULL,
	"target_date" varchar(20) NOT NULL,
	"status" varchar(30) NOT NULL,
	"photo_url" varchar(500),
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "five_s_soc_photo_no_base64" CHECK ("fives"."five_s_soc_logs"."photo_url" IS NULL OR ("fives"."five_s_soc_logs"."photo_url" NOT LIKE 'data:%' AND "fives"."five_s_soc_logs"."photo_url" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."impact_actions" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"kaizen_sr_no" varchar(64) NOT NULL,
	"kaizen_title" varchar(500) NOT NULL,
	"department" varchar(100) NOT NULL,
	"category" varchar(80) NOT NULL,
	"impact_description" text NOT NULL,
	"assigned_owner" varchar(200) NOT NULL,
	"target_date" varchar(20) NOT NULL,
	"status" varchar(40) DEFAULT 'Open' NOT NULL,
	"action_taken" text DEFAULT '' NOT NULL,
	"closed_date" varchar(20) DEFAULT '' NOT NULL,
	"verified_by" varchar(200) DEFAULT '' NOT NULL,
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."kaizens" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"sr_no" varchar(32) NOT NULL,
	"month" varchar(30) NOT NULL,
	"suggestion_date" varchar(20) NOT NULL,
	"title" varchar(500) NOT NULL,
	"problem_before" text DEFAULT '' NOT NULL,
	"counter_measure_after" text DEFAULT '' NOT NULL,
	"area" varchar(200) DEFAULT '' NOT NULL,
	"minifactory" varchar(100) DEFAULT '' NOT NULL,
	"location" varchar(200) DEFAULT '' NOT NULL,
	"machine" varchar(200) DEFAULT '' NOT NULL,
	"closing_target_date" varchar(20) DEFAULT '' NOT NULL,
	"implemented_date" varchar(20) DEFAULT '' NOT NULL,
	"cost_save" integer DEFAULT 0 NOT NULL,
	"benefits" jsonb DEFAULT '{"p":false,"q":false,"c":false,"d":false,"s":false,"m":false}'::jsonb NOT NULL,
	"idea_by" varchar(200) DEFAULT '' NOT NULL,
	"implemented_by" varchar(200) DEFAULT '' NOT NULL,
	"prepared_by" varchar(200) DEFAULT '' NOT NULL,
	"approved_by" varchar(200) DEFAULT '' NOT NULL,
	"verified_by" varchar(200) DEFAULT '' NOT NULL,
	"status" varchar(40) DEFAULT 'Pending' NOT NULL,
	"classification" varchar(40) DEFAULT 'Pending' NOT NULL,
	"remark" text DEFAULT '' NOT NULL,
	"photo_before" varchar(500),
	"photo_after" varchar(500),
	"result" text DEFAULT '' NOT NULL,
	"impact_assessment" jsonb,
	"cft_votes" jsonb,
	"plant_id" varchar(64),
	"area_id" varchar(64),
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kaizens_photo_before_no_base64" CHECK ("fives"."kaizens"."photo_before" IS NULL OR ("fives"."kaizens"."photo_before" NOT LIKE 'data:%' AND "fives"."kaizens"."photo_before" NOT LIKE '%base64,%')),
	CONSTRAINT "kaizens_photo_after_no_base64" CHECK ("fives"."kaizens"."photo_after" IS NULL OR ("fives"."kaizens"."photo_after" NOT LIKE 'data:%' AND "fives"."kaizens"."photo_after" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."media_assets" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"storage_driver" varchar(20) DEFAULT 'disk' NOT NULL,
	"module" varchar(50) NOT NULL,
	"object_key" varchar(500) NOT NULL,
	"url" varchar(500) NOT NULL,
	"original_name" varchar(255) DEFAULT '' NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"size_bytes" integer NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"uploaded_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_assets_url_no_base64" CHECK ("fives"."media_assets"."url" IS NULL OR ("fives"."media_assets"."url" NOT LIKE 'data:%' AND "fives"."media_assets"."url" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."number_sequences" (
	"seq_key" varchar(64) PRIMARY KEY NOT NULL,
	"prefix" varchar(24) NOT NULL,
	"year" integer NOT NULL,
	"last_value" integer DEFAULT 0 NOT NULL,
	"padding" integer DEFAULT 3 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."plants" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"name" varchar(150) NOT NULL,
	"city" varchar(100) DEFAULT '' NOT NULL,
	"state" varchar(100) DEFAULT '' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."ppsr_meetings" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"meeting_date" varchar(20) NOT NULL,
	"chairperson" varchar(200) NOT NULL,
	"attendees" text DEFAULT '' NOT NULL,
	"key_discussion_points" text DEFAULT '' NOT NULL,
	"discussed_ppsr_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"next_review_date" varchar(20) DEFAULT '' NOT NULL,
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."ppsr_reports" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"ppsr_no" varchar(32) NOT NULL,
	"title" varchar(500) NOT NULL,
	"problem_statement" text DEFAULT '' NOT NULL,
	"root_cause_analysis" text DEFAULT '' NOT NULL,
	"containment_action" text DEFAULT '' NOT NULL,
	"permanent_corrective_action" text DEFAULT '' NOT NULL,
	"validation_check" text DEFAULT '' NOT NULL,
	"status" varchar(40) DEFAULT 'Open' NOT NULL,
	"target_date" varchar(20) DEFAULT '' NOT NULL,
	"lead_owner" varchar(200) DEFAULT '' NOT NULL,
	"sketch_photo" varchar(500),
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ppsr_sketch_photo_no_base64" CHECK ("fives"."ppsr_reports"."sketch_photo" IS NULL OR ("fives"."ppsr_reports"."sketch_photo" NOT LIKE 'data:%' AND "fives"."ppsr_reports"."sketch_photo" NOT LIKE '%base64,%'))
);
--> statement-breakpoint
CREATE TABLE "fives"."safety_incidents" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"incident_no" varchar(32) NOT NULL,
	"incident_date" varchar(20) NOT NULL,
	"type" varchar(80) NOT NULL,
	"area" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"reported_by" varchar(200) NOT NULL,
	"immediate_action" text DEFAULT '' NOT NULL,
	"status" varchar(30) DEFAULT 'Open' NOT NULL,
	"target_date" varchar(20) DEFAULT '' NOT NULL,
	"closed_date" varchar(20) DEFAULT '' NOT NULL,
	"created_by_user_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."users" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"employee_code" varchar(50) NOT NULL,
	"username" varchar(100) NOT NULL,
	"full_name" varchar(150) NOT NULL,
	"display_label" varchar(200) NOT NULL,
	"email" varchar(200) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"role" "fives"."user_role" NOT NULL,
	"designation" varchar(150) DEFAULT '' NOT NULL,
	"department" varchar(100) DEFAULT '' NOT NULL,
	"plant_id" varchar(64),
	"zone_id" varchar(64),
	"area_id" varchar(64),
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fives"."zones" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"plant_id" varchar(64) NOT NULL,
	"code" varchar(50) NOT NULL,
	"name" varchar(150) NOT NULL,
	"minifactory" varchar(64) DEFAULT '' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fives"."areas" ADD CONSTRAINT "areas_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."areas" ADD CONSTRAINT "areas_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_audit_id_five_s_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "fives"."five_s_audits"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_assigned_to_user_id_users_id_fk" FOREIGN KEY ("assigned_to_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_verified_by_user_id_users_id_fk" FOREIGN KEY ("verified_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_actions" ADD CONSTRAINT "five_s_actions_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audit_checklist_items" ADD CONSTRAINT "five_s_audit_checklist_items_audit_id_five_s_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "fives"."five_s_audits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_auditor_user_id_users_id_fk" FOREIGN KEY ("auditor_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_audits" ADD CONSTRAINT "five_s_audits_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_tagged_by_user_id_users_id_fk" FOREIGN KEY ("tagged_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_disposition_approved_by_user_id_users_id_fk" FOREIGN KEY ("disposition_approved_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."five_s_soc_logs" ADD CONSTRAINT "five_s_soc_logs_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."impact_actions" ADD CONSTRAINT "impact_actions_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."kaizens" ADD CONSTRAINT "kaizens_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."kaizens" ADD CONSTRAINT "kaizens_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."kaizens" ADD CONSTRAINT "kaizens_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."media_assets" ADD CONSTRAINT "media_assets_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."ppsr_meetings" ADD CONSTRAINT "ppsr_meetings_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."ppsr_reports" ADD CONSTRAINT "ppsr_reports_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."safety_incidents" ADD CONSTRAINT "safety_incidents_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "fives"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."users" ADD CONSTRAINT "users_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."users" ADD CONSTRAINT "users_zone_id_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "fives"."zones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."users" ADD CONSTRAINT "users_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "fives"."areas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fives"."zones" ADD CONSTRAINT "zones_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "fives"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "areas_code_uidx" ON "fives"."areas" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "areas_name_uidx" ON "fives"."areas" USING btree ("name");--> statement-breakpoint
CREATE INDEX "areas_zone_idx" ON "fives"."areas" USING btree ("zone_id");--> statement-breakpoint
CREATE UNIQUE INDEX "five_s_actions_no_uidx" ON "fives"."five_s_actions" USING btree ("action_no");--> statement-breakpoint
CREATE INDEX "five_s_actions_status_idx" ON "fives"."five_s_actions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "five_s_checklist_audit_idx" ON "fives"."five_s_audit_checklist_items" USING btree ("audit_id");--> statement-breakpoint
CREATE UNIQUE INDEX "five_s_audits_no_uidx" ON "fives"."five_s_audits" USING btree ("audit_no");--> statement-breakpoint
CREATE INDEX "five_s_audits_area_idx" ON "fives"."five_s_audits" USING btree ("area_id");--> statement-breakpoint
CREATE INDEX "five_s_audits_date_idx" ON "fives"."five_s_audits" USING btree ("audit_date");--> statement-breakpoint
CREATE UNIQUE INDEX "five_s_red_tags_no_uidx" ON "fives"."five_s_red_tags" USING btree ("tag_no");--> statement-breakpoint
CREATE INDEX "five_s_red_tags_status_idx" ON "fives"."five_s_red_tags" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "five_s_soc_logs_no_uidx" ON "fives"."five_s_soc_logs" USING btree ("soc_no");--> statement-breakpoint
CREATE INDEX "five_s_soc_logs_status_idx" ON "fives"."five_s_soc_logs" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "kaizens_sr_no_uidx" ON "fives"."kaizens" USING btree ("sr_no");--> statement-breakpoint
CREATE INDEX "kaizens_status_idx" ON "fives"."kaizens" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_object_key_uidx" ON "fives"."media_assets" USING btree ("object_key");--> statement-breakpoint
CREATE UNIQUE INDEX "plants_code_uidx" ON "fives"."plants" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "ppsr_reports_no_uidx" ON "fives"."ppsr_reports" USING btree ("ppsr_no");--> statement-breakpoint
CREATE UNIQUE INDEX "users_employee_code_uidx" ON "fives"."users" USING btree ("employee_code");--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_uidx" ON "fives"."users" USING btree ("username");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_uidx" ON "fives"."users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_idx" ON "fives"."users" USING btree ("role");--> statement-breakpoint
CREATE UNIQUE INDEX "zones_code_uidx" ON "fives"."zones" USING btree ("code");--> statement-breakpoint
CREATE INDEX "zones_plant_idx" ON "fives"."zones" USING btree ("plant_id");