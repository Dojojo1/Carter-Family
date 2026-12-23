-- AlterTable
ALTER TABLE "Warehouse" ADD COLUMN     "allowedGradeIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

