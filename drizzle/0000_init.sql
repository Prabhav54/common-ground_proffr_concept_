CREATE TABLE `companies` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`domain` text,
	`domain_verified` integer DEFAULT false NOT NULL,
	`sector` text NOT NULL,
	`stage` text NOT NULL,
	`stage_raw` text NOT NULL,
	`raise` text NOT NULL,
	`round_date` text NOT NULL,
	`investors` text NOT NULL,
	`product` text NOT NULL,
	`city` text,
	`hq_note` text NOT NULL,
	`best_fit_role` text NOT NULL,
	`hook` text NOT NULL,
	`why_me` text NOT NULL,
	`teardown_idea` text NOT NULL,
	`contact_hint` text NOT NULL,
	`list_day` integer,
	`top_pick` integer,
	`milestones` text NOT NULL,
	`sources` text NOT NULL,
	`research_status` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `email_checks` (
	`domain` text PRIMARY KEY NOT NULL,
	`result` text NOT NULL,
	`checked_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `outreach` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`person_id` text NOT NULL,
	`status` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`tone` text NOT NULL,
	`kind` text NOT NULL,
	`provider` text NOT NULL,
	`facts_used` text NOT NULL,
	`test_recipient` text,
	`preview_url` text,
	`message_id` text,
	`sent_at` text,
	`follow_up_on` text,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`person_id`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `outreach_session_idx` ON `outreach` (`session_id`);--> statement-breakpoint
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`company_id` text NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`education` text NOT NULL,
	`prior_companies` text NOT NULL,
	`notable` text NOT NULL,
	`sources` text NOT NULL,
	FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `people_company_idx` ON `people` (`company_id`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`session_id` text PRIMARY KEY NOT NULL,
	`raw_text` text DEFAULT '' NOT NULL,
	`facts` text NOT NULL,
	`test_email` text,
	`updated_at` text NOT NULL
);
