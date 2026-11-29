CREATE TABLE "StudentAccess" (
  "clientId" UUID NOT NULL PRIMARY KEY,
  "phoneKey" VARCHAR(20) NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "lastLoginAt" TIMESTAMPTZ(3),
  CONSTRAINT "StudentAccess_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "StudentAccess_phoneKey_check" CHECK ("phoneKey" ~ '^[0-9]{8,20}$')
);
CREATE UNIQUE INDEX "StudentAccess_phoneKey_key" ON "StudentAccess"("phoneKey");

CREATE TABLE "StudentSession" (
  "id" UUID NOT NULL PRIMARY KEY,
  "tokenHash" CHAR(64) NOT NULL,
  "csrfTokenHash" CHAR(64) NOT NULL,
  "clientId" UUID NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  "revokedAt" TIMESTAMPTZ(3),
  CONSTRAINT "StudentSession_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "StudentAccess"("clientId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "StudentSession_tokenHash_key" ON "StudentSession"("tokenHash");
CREATE INDEX "StudentSession_clientId_revokedAt_idx" ON "StudentSession"("clientId", "revokedAt");
CREATE INDEX "StudentSession_expiresAt_idx" ON "StudentSession"("expiresAt");
