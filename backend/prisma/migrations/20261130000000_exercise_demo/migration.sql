ALTER TABLE "Exercise" ADD COLUMN "demoKey" VARCHAR(80);
ALTER TABLE "Exercise" ADD COLUMN "demoUrl" VARCHAR(500);
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_demoKey_check" CHECK ("demoKey" IS NULL OR "demoKey" ~ '^[a-z0-9-]{1,80}$');
ALTER TABLE "Exercise" ADD CONSTRAINT "Exercise_demoUrl_check" CHECK ("demoUrl" IS NULL OR "demoUrl" ~ '^https://');
