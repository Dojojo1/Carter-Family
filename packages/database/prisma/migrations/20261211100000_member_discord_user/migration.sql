-- AlterTable
ALTER TABLE "Member" ADD COLUMN "discordUserId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Member_discordUserId_key" ON "Member"("discordUserId");
