-- Armes à feu découpées par type : pistolets (les anciennes armes à feu), fusils automatiques, armes lourdes.
ALTER TYPE "ItemCategory" RENAME VALUE 'FIREARMS' TO 'PISTOLS';
ALTER TYPE "ItemCategory" ADD VALUE 'RIFLES' AFTER 'PISTOLS';
ALTER TYPE "ItemCategory" ADD VALUE 'HEAVY_WEAPONS' AFTER 'RIFLES';
