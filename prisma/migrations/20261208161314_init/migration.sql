-- CreateEnum
CREATE TYPE "FeedbackVerdict" AS ENUM ('AGREE', 'DISAGREE');

-- CreateEnum
CREATE TYPE "AdjustmentReason" AS ENUM ('FEEDBACK_AGREE', 'FEEDBACK_DISAGREE', 'RESET');

-- CreateTable
CREATE TABLE "profiles" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_logs" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "species" TEXT NOT NULL,
    "input" JSONB NOT NULL,
    "output" JSONB NOT NULL,
    "adaptationSnapshot" JSONB NOT NULL,
    "rulesetVersion" TEXT NOT NULL,
    "algorithmVersion" TEXT NOT NULL,
    "llmUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analysis_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feedbacks" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "analysisLogId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "verdict" "FeedbackVerdict" NOT NULL,
    "comment" TEXT,
    "evidenceUrl" TEXT,
    "appliedDelta" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adaptations" (
    "profileId" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "delta" DOUBLE PRECISION NOT NULL,
    "hasSourceBacked" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "adaptations_pkey" PRIMARY KEY ("profileId","ruleId")
);

-- CreateTable
CREATE TABLE "adjustment_logs" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "ruleId" TEXT,
    "oldDelta" DOUBLE PRECISION NOT NULL,
    "newDelta" DOUBLE PRECISION NOT NULL,
    "reason" "AdjustmentReason" NOT NULL,
    "feedbackId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "adjustment_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "analysis_logs_profileId_createdAt_idx" ON "analysis_logs"("profileId", "createdAt");

-- CreateIndex
CREATE INDEX "feedbacks_profileId_createdAt_idx" ON "feedbacks"("profileId", "createdAt");

-- CreateIndex
CREATE INDEX "feedbacks_analysisLogId_idx" ON "feedbacks"("analysisLogId");

-- CreateIndex
CREATE INDEX "adjustment_logs_profileId_createdAt_idx" ON "adjustment_logs"("profileId", "createdAt");

-- AddForeignKey
ALTER TABLE "analysis_logs" ADD CONSTRAINT "analysis_logs_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedbacks" ADD CONSTRAINT "feedbacks_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedbacks" ADD CONSTRAINT "feedbacks_analysisLogId_fkey" FOREIGN KEY ("analysisLogId") REFERENCES "analysis_logs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adaptations" ADD CONSTRAINT "adaptations_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adjustment_logs" ADD CONSTRAINT "adjustment_logs_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
