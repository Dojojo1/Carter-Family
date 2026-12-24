-- Le ticket s'ouvre avant le formulaire : la candidature garde la date de son envoi.
ALTER TABLE "Application" ADD COLUMN "submittedAt" TIMESTAMP(3);

-- Les candidatures déjà ouvertes avaient leur formulaire complet.
UPDATE "Application" SET "submittedAt" = "openedAt" WHERE "status" <> 'DRAFT';

-- Le formulaire se remplit partie par partie, dans n'importe quel ordre : plus de fenêtre suivante.
ALTER TABLE "Application" DROP COLUMN "step";
