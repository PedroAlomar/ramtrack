CREATE TABLE `fx_rates` (
	`month` varchar(7) NOT NULL,
	`official` decimal(10,2) NOT NULL,
	`blue` decimal(10,2) NOT NULL,
	`card` decimal(10,2) NOT NULL,
	`mep` decimal(10,2) NOT NULL,
	CONSTRAINT `fx_rates_month` PRIMARY KEY(`month`)
);
--> statement-breakpoint
CREATE TABLE `price_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeId` varchar(48) NOT NULL,
	`family` varchar(24) NOT NULL,
	`month` varchar(7) NOT NULL,
	`priceArs` int NOT NULL,
	`priceUsd` decimal(10,2) NOT NULL,
	CONSTRAINT `price_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ram_offers` (
	`id` varchar(64) NOT NULL,
	`storeId` varchar(48) NOT NULL,
	`productName` varchar(160) NOT NULL,
	`brand` varchar(48) NOT NULL,
	`memoryType` enum('DDR4','DDR5') NOT NULL,
	`capacityGb` int NOT NULL,
	`modules` int NOT NULL,
	`speedMhz` int NOT NULL,
	`priceArs` int NOT NULL,
	`priceUsd` decimal(10,2) NOT NULL,
	`stock` int NOT NULL,
	`quality` enum('relevado','modelado') NOT NULL,
	`url` varchar(255) NOT NULL,
	`updatedAt` date NOT NULL,
	CONSTRAINT `ram_offers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sales_estimates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`storeId` varchar(48) NOT NULL,
	`month` varchar(7) NOT NULL,
	`units` int NOT NULL,
	`revenueArs` bigint NOT NULL,
	CONSTRAINT `sales_estimates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stores` (
	`id` varchar(48) NOT NULL,
	`name` varchar(96) NOT NULL,
	`kind` enum('local','marketplace','international') NOT NULL,
	`url` varchar(255) NOT NULL,
	`accent` varchar(16) NOT NULL,
	`rating` decimal(3,2) NOT NULL,
	`notes` text,
	CONSTRAINT `stores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `price_history_store_month_idx` ON `price_history` (`storeId`,`month`);--> statement-breakpoint
CREATE INDEX `price_history_family_idx` ON `price_history` (`family`);--> statement-breakpoint
CREATE INDEX `ram_offers_store_idx` ON `ram_offers` (`storeId`);--> statement-breakpoint
CREATE INDEX `ram_offers_type_idx` ON `ram_offers` (`memoryType`);--> statement-breakpoint
CREATE INDEX `sales_estimates_month_idx` ON `sales_estimates` (`month`);