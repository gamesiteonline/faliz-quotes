CREATE TABLE `quote_catalog` (
	`id` int AUTO_INCREMENT NOT NULL,
	`text` text NOT NULL,
	`fingerprint` varchar(64) NOT NULL,
	`author` varchar(255) NOT NULL,
	`category` varchar(64) NOT NULL,
	`source` varchar(512),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `quote_catalog_id` PRIMARY KEY(`id`),
	CONSTRAINT `quote_catalog_fingerprint_unique` UNIQUE(`fingerprint`)
);
