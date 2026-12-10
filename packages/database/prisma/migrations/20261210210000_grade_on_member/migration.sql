-- Le grade du compte passe sur son membre quand le membre n'en a pas (ADR 0016).
UPDATE "Member" AS m SET "gradeId" = a."gradeId" FROM "Account" AS a
WHERE a."memberId" = m."id" AND m."gradeId" IS NULL AND a."gradeId" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "Account" DROP CONSTRAINT "Account_gradeId_fkey";

-- AlterTable
ALTER TABLE "Account" DROP COLUMN "gradeId";

