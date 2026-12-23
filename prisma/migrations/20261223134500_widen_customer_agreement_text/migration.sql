-- Smart Laybuy — widen CustomerAgreement / User text columns that Prisma mapped to VARCHAR(191).
-- Safe to run on production MySQL/MariaDB after the owner approves the migration.
-- Additive and non-destructive: VARCHAR/TEXT -> TEXT/LONGTEXT keeps existing values.
-- Repeatable: each MODIFY runs only when the column is not already the target type.
-- Does NOT restore HTML already truncated to 191 characters; those rows need fallback rendering.
-- Preferred Hostinger command after merge approval:
--   npx prisma db push
-- Or apply this SQL in phpMyAdmin / mysql client against the production database.

SET @db := DATABASE();

-- CustomerAgreement.contractHtml: full signup agreement HTML (~20k chars).
SET @dtype := (
  SELECT DATA_TYPE FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'contractHtml'
);
SET @sql := IF(
  @dtype IS NOT NULL AND @dtype <> 'longtext',
  'ALTER TABLE `CustomerAgreement` MODIFY `contractHtml` LONGTEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- CustomerAgreement.emailError: provider/network messages can exceed 191 chars.
SET @dtype := (
  SELECT DATA_TYPE FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'emailError'
);
SET @sql := IF(
  @dtype IS NOT NULL AND @dtype NOT IN ('text', 'mediumtext', 'longtext'),
  'ALTER TABLE `CustomerAgreement` MODIFY `emailError` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- CustomerAgreement addresses: legal-record copies; match LaybuyApplication TEXT.
SET @dtype := (
  SELECT DATA_TYPE FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'address'
);
SET @sql := IF(
  @dtype IS NOT NULL AND @dtype NOT IN ('text', 'mediumtext', 'longtext'),
  'ALTER TABLE `CustomerAgreement` MODIFY `address` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @dtype := (
  SELECT DATA_TYPE FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'CustomerAgreement' AND COLUMN_NAME = 'deliveryAddress'
);
SET @sql := IF(
  @dtype IS NOT NULL AND @dtype NOT IN ('text', 'mediumtext', 'longtext'),
  'ALTER TABLE `CustomerAgreement` MODIFY `deliveryAddress` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- User addresses: same fields collected at signup; no max length in the form.
SET @dtype := (
  SELECT DATA_TYPE FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'User' AND COLUMN_NAME = 'address'
);
SET @sql := IF(
  @dtype IS NOT NULL AND @dtype NOT IN ('text', 'mediumtext', 'longtext'),
  'ALTER TABLE `User` MODIFY `address` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @dtype := (
  SELECT DATA_TYPE FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'User' AND COLUMN_NAME = 'deliveryAddress'
);
SET @sql := IF(
  @dtype IS NOT NULL AND @dtype NOT IN ('text', 'mediumtext', 'longtext'),
  'ALTER TABLE `User` MODIFY `deliveryAddress` TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
