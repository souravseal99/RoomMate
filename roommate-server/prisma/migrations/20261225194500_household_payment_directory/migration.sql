CREATE TABLE "HouseholdPaymentHandle" (
    "household_member_id" TEXT NOT NULL,
    "upiId" TEXT NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "version" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "HouseholdPaymentHandle_pkey" PRIMARY KEY ("household_member_id"),
    CONSTRAINT "HouseholdPaymentHandle_household_member_id_fkey" FOREIGN KEY ("household_member_id") REFERENCES "HouseholdMember"("household_member_id") ON DELETE CASCADE ON UPDATE CASCADE
);
