ALTER TABLE "User" ADD COLUMN "phone" TEXT;
ALTER TABLE "Child" ADD COLUMN "doctor" TEXT, ADD COLUMN "hospital" TEXT;
ALTER TABLE "Immunisation" ADD COLUMN "administeredDate" TIMESTAMP(3);
