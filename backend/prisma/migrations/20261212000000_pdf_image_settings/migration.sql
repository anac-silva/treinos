-- Imagem de fundo do PDF: visibilidade ajustável, opção de manter cores e imagem no canto superior esquerdo.
ALTER TABLE "Client" ADD COLUMN "pdfImageOpacity" SMALLINT NOT NULL DEFAULT 16;
ALTER TABLE "Client" ADD COLUMN "pdfImageColor" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Client" ADD COLUMN "pdfImageCorner" BOOLEAN NOT NULL DEFAULT true;
