ALTER TABLE "Exercise" ADD COLUMN "muscleGroup" VARCHAR(40);
ALTER TABLE "Client" ADD COLUMN "pdfTitle" VARCHAR(40);
ALTER TABLE "Client" ADD COLUMN "pdfColor" VARCHAR(7);
ALTER TABLE "Client" ADD COLUMN "pdfMascot" VARCHAR(20);
ALTER TABLE "Client" ADD CONSTRAINT "Client_pdfColor_check" CHECK ("pdfColor" IS NULL OR "pdfColor" ~ '^#[0-9a-f]{6}$');
ALTER TABLE "WorkoutSheet" ADD COLUMN "frequency" VARCHAR(60);
ALTER TABLE "WorkoutSheet" ADD COLUMN "startsOn" DATE;
ALTER TABLE "WorkoutPlan" ADD COLUMN "durationMinutes" INTEGER;
ALTER TABLE "WorkoutPlan" ADD CONSTRAINT "WorkoutPlan_durationMinutes_check" CHECK ("durationMinutes" IS NULL OR "durationMinutes" BETWEEN 1 AND 600);

CREATE TABLE "ClientThemeImage" (
  "id" UUID NOT NULL PRIMARY KEY,
  "clientId" UUID NOT NULL,
  "position" INTEGER NOT NULL,
  "mimeType" VARCHAR(20) NOT NULL,
  "data" BYTEA NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClientThemeImage_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ClientThemeImage_position_check" CHECK ("position" BETWEEN 0 AND 5),
  CONSTRAINT "ClientThemeImage_size_check" CHECK (octet_length("data") <= 1048576)
);
CREATE UNIQUE INDEX "ClientThemeImage_clientId_position_key" ON "ClientThemeImage"("clientId", "position");
