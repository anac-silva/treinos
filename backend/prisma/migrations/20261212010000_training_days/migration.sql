-- Dias de treino do aluno (contador de dias e semanas seguidas no app).
CREATE TABLE "TrainingDay" (
    "clientId" UUID NOT NULL,
    "day" DATE NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TrainingDay_pkey" PRIMARY KEY ("clientId","day")
);
ALTER TABLE "TrainingDay" ADD CONSTRAINT "TrainingDay_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;
