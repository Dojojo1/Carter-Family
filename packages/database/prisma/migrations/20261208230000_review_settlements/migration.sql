-- AlterTable
ALTER TABLE "JustificationReview" DROP CONSTRAINT "JustificationReview_pkey",
DROP COLUMN "updatedAt",
DROP COLUMN "weekStart",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "id" TEXT NOT NULL,
ADD COLUMN     "quantity" INTEGER NOT NULL DEFAULT 0,
ADD CONSTRAINT "JustificationReview_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "JustificationReview_memberId_itemId_idx" ON "JustificationReview"("memberId", "itemId");

