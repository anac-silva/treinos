-- Biblioteca de vídeos por personal: vídeos do site removidos da lista e vídeos próprios por link.
ALTER TABLE "AppSettings" ADD COLUMN "hiddenDemoKeys" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "AppSettings" ADD COLUMN "customDemos" JSONB NOT NULL DEFAULT '[]';
