-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "announcedAt" TIMESTAMP(3),
ADD COLUMN     "remindedFor" TIMESTAMP(3);

-- Les événements déjà créés ne sont pas annoncés après coup (ADR 0022).
UPDATE "Event" SET "announcedAt" = CURRENT_TIMESTAMP;
