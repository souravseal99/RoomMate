ALTER TABLE "Session"
  ADD COLUMN "remember_me" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "max_expires_at" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '7 days');

CREATE INDEX IF NOT EXISTS "Session_user_id_idx" ON "Session"("user_id");
CREATE INDEX IF NOT EXISTS "Session_expires_at_idx" ON "Session"("expires_at");
