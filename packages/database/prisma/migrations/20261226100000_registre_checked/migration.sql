-- Vérification des coffres (ADR 0039) : jusqu'où le salon de registre a été relu.
ALTER TABLE "Warehouse" ADD COLUMN "registreCheckedId" TEXT;
