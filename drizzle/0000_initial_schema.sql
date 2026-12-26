CREATE TABLE `activities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`garmin_activity_id` integer,
	`fit_sha256` text,
	`activity_type` text NOT NULL,
	`activity_name` text NOT NULL,
	`average_speed` real,
	`max_speed` real,
	`avg_heart_rate` integer,
	`max_heart_rate` integer,
	`device_manufacturer` text,
	`device_name` text,
	`avg_elevation` real,
	`elevation_gain` real,
	`begin_timestamp` integer,
	`calories` real,
	`distance` real,
	`duration` real,
	`location_name` text NOT NULL,
	`moving_duration` real,
	`import_source` text NOT NULL,
	`imported_at` text NOT NULL,
	`hide_activity` integer DEFAULT 0 NOT NULL,
	`route_geojson` blob,
	`route_geojson_simplified` blob
);
--> statement-breakpoint
CREATE UNIQUE INDEX `activities_garmin_activity_id_unique` ON `activities` (`garmin_activity_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `activities_fit_sha256_unique` ON `activities` (`fit_sha256`);
