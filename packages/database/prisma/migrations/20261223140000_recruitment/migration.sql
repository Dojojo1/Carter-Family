-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('DRAFT', 'OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "ApplicationDecision" AS ENUM ('ACCEPTED', 'REFUSED');

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "discordUserId" TEXT NOT NULL,
    "discordName" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'DRAFT',
    "answers" JSONB NOT NULL DEFAULT '{}',
    "step" INTEGER NOT NULL DEFAULT 0,
    "channelId" TEXT,
    "decision" "ApplicationDecision",
    "decidedByName" TEXT,
    "decidedAt" TIMESTAMP(3),
    "transcript" JSONB,
    "closedByName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "openedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationPhoto" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "imageId" TEXT NOT NULL,

    CONSTRAINT "ApplicationPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Application_channelId_key" ON "Application"("channelId");

-- CreateIndex
CREATE INDEX "Application_discordUserId_idx" ON "Application"("discordUserId");

-- CreateIndex
CREATE INDEX "Application_status_idx" ON "Application"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationPhoto_imageId_key" ON "ApplicationPhoto"("imageId");

-- CreateIndex
CREATE INDEX "ApplicationPhoto_applicationId_idx" ON "ApplicationPhoto"("applicationId");

-- AddForeignKey
ALTER TABLE "ApplicationPhoto" ADD CONSTRAINT "ApplicationPhoto_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationPhoto" ADD CONSTRAINT "ApplicationPhoto_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Image"("id") ON DELETE CASCADE ON UPDATE CASCADE;

