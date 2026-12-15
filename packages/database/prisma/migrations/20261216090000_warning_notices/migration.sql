-- AlterTable
ALTER TABLE "Warning" ADD COLUMN     "notifiedAt" TIMESTAMP(3);

-- Les avertissements déjà donnés ne sont pas envoyés après coup (ADR 0024).
UPDATE "Warning" SET "notifiedAt" = CURRENT_TIMESTAMP;
