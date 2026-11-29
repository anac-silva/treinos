ALTER TABLE "AppSettings" ADD COLUMN "themeColor" VARCHAR(7) NOT NULL DEFAULT '#580b1e';
ALTER TABLE "AppSettings" ADD COLUMN "themeMode" VARCHAR(5) NOT NULL DEFAULT 'light';
ALTER TABLE "AppSettings" ADD CONSTRAINT "AppSettings_themeColor_check" CHECK ("themeColor" ~ '^#[0-9a-f]{6}$');
ALTER TABLE "AppSettings" ADD CONSTRAINT "AppSettings_themeMode_check" CHECK ("themeMode" IN ('light', 'dark'));
