-- Add device and location metadata to sessions for active session management.
ALTER TABLE "Session"
ADD COLUMN "device_type" TEXT,
ADD COLUMN "browser" TEXT,
ADD COLUMN "os" TEXT,
ADD COLUMN "ip_address" TEXT,
ADD COLUMN "approx_location" TEXT,
ADD COLUMN "last_active_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;
