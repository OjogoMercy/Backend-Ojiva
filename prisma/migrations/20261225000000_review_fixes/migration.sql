-- Gender becomes an enum. Existing values are converted, not dropped; an
-- unrecognised value makes this migration fail instead of losing data.
CREATE TYPE "Gender" AS ENUM ('Male', 'Female', 'Other');

ALTER TABLE "Child" ALTER COLUMN "gender" TYPE "Gender" USING (
  CASE lower(trim("gender"))
    WHEN 'male' THEN 'Male'
    WHEN 'female' THEN 'Female'
    WHEN 'other' THEN 'Other'
    ELSE "gender"
  END
)::"Gender";

ALTER TABLE "Otp" ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "Child_userId_idx" ON "Child"("userId");
CREATE INDEX "GrowthRecord_childId_idx" ON "GrowthRecord"("childId");

-- Case-insensitive uniqueness, which the Prisma schema cannot express.
CREATE UNIQUE INDEX "User_email_lower_key" ON "User"(lower("email"));
CREATE UNIQUE INDEX "Child_userId_name_dateOfBirth_key" ON "Child"("userId", lower("name"), "dateOfBirth");
