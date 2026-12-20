ALTER TABLE `budgets` ADD `is_archived` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `tags` ADD `is_archived` integer DEFAULT false NOT NULL;