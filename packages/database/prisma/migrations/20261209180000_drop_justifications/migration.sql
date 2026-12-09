-- Plus aucune justification : ni règle par objet, ni revues d'écarts, ni tolérance (ADR 0010).
DROP TABLE "JustificationReview";

DROP TYPE "ReviewStatus";

ALTER TABLE "Item" DROP COLUMN "rule";

DROP TYPE "ItemRule";

DELETE FROM "Setting" WHERE "key" = 'tolerance';
