-- Smart Laybuy — immutable laybuy application record
-- Safe to run on production MySQL/MariaDB after Eben approves the migration.
-- Repeatable: CREATE TABLE IF NOT EXISTS, and ADD COLUMN only when missing.
-- Preferred Hostinger command after merge approval:
--   npx prisma db push
-- Or apply this SQL in phpMyAdmin / mysql client against the production database.

-- Additive consent/audit columns on existing signup agreements (nullable, backwards compatible).
SET @db := DATABASE();

SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'termsVersion'
);
SET @sql := IF(@exists = 0, 'ALTER TABLE `CustomerAgreement` ADD COLUMN `termsVersion` VARCHAR(191) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'ipAddress'
);
SET @sql := IF(@exists = 0, 'ALTER TABLE `CustomerAgreement` ADD COLUMN `ipAddress` VARCHAR(191) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'userAgent'
);
SET @sql := IF(@exists = 0, 'ALTER TABLE `CustomerAgreement` ADD COLUMN `userAgent` TEXT NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS `LaybuyApplication` (
  `id` VARCHAR(191) NOT NULL,
  `contractId` VARCHAR(191) NOT NULL,
  `applicationNumber` VARCHAR(191) NOT NULL,
  `fullName` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `dateOfBirth` VARCHAR(191) NOT NULL,
  `address` TEXT NOT NULL,
  `deliveryAddress` TEXT NOT NULL,
  `homePhone` VARCHAR(191) NOT NULL DEFAULT '',
  `mobilePhone` VARCHAR(191) NOT NULL,
  `idType` VARCHAR(191) NOT NULL,
  `idNumber` VARCHAR(191) NOT NULL,
  `termsAccepted` BOOLEAN NOT NULL,
  `termsAcceptedAt` DATETIME(3) NOT NULL,
  `termsVersion` VARCHAR(191) NOT NULL,
  `consentTextSnapshot` TEXT NOT NULL,
  `ipAddress` VARCHAR(191) NULL,
  `userAgent` TEXT NULL,
  `snapshotJson` LONGTEXT NOT NULL,
  `agreementHtml` LONGTEXT NOT NULL,
  `contentHash` VARCHAR(191) NOT NULL,
  `customerEmailedAt` DATETIME(3) NULL,
  `customerEmailStatus` VARCHAR(191) NOT NULL DEFAULT 'pending',
  `customerEmailError` TEXT NULL,
  `customerResendId` VARCHAR(191) NULL,
  `merchantEmailedAt` DATETIME(3) NULL,
  `merchantEmailStatus` VARCHAR(191) NOT NULL DEFAULT 'pending',
  `merchantEmailError` TEXT NULL,
  `merchantResendId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `LaybuyApplication_contractId_key` (`contractId`),
  UNIQUE INDEX `LaybuyApplication_applicationNumber_key` (`applicationNumber`),
  INDEX `LaybuyApplication_email_idx` (`email`),
  INDEX `LaybuyApplication_contentHash_idx` (`contentHash`),
  CONSTRAINT `LaybuyApplication_contractId_fkey`
    FOREIGN KEY (`contractId`) REFERENCES `LaybuyContract`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
