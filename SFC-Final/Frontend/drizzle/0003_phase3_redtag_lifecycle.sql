ALTER TABLE "fives"."five_s_red_tags" ADD COLUMN "holding_location" varchar(200) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD COLUMN "audit_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD COLUMN "source_red_flag_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fives"."five_s_red_tags" ADD CONSTRAINT "five_s_red_tags_audit_id_five_s_audits_id_fk" FOREIGN KEY ("audit_id") REFERENCES "fives"."five_s_audits"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "five_s_red_tags_source_rf_idx" ON "fives"."five_s_red_tags" USING btree ("source_red_flag_id");--> statement-breakpoint
CREATE INDEX "five_s_red_tags_audit_idx" ON "fives"."five_s_red_tags" USING btree ("audit_id");--> statement-breakpoint
CREATE INDEX "five_s_red_tags_date_status_idx" ON "fives"."five_s_red_tags" USING btree ("date_tagged","status");