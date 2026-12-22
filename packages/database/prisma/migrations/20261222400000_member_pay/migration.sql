-- CreateTable
CREATE TABLE "MemberPay" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "amount" INTEGER NOT NULL,
    "ledgerEntryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MemberPay_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MemberPay_ledgerEntryId_key" ON "MemberPay"("ledgerEntryId");

-- CreateIndex
CREATE UNIQUE INDEX "MemberPay_memberId_weekStart_key" ON "MemberPay"("memberId", "weekStart");

-- AddForeignKey
ALTER TABLE "MemberPay" ADD CONSTRAINT "MemberPay_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemberPay" ADD CONSTRAINT "MemberPay_ledgerEntryId_fkey" FOREIGN KEY ("ledgerEntryId") REFERENCES "LedgerEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

