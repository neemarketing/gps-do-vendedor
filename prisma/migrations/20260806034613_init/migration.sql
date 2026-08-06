-- CreateEnum
CREATE TYPE "MeetingStatus" AS ENUM ('UPLOADED', 'TRANSCRIBING', 'TRANSCRIBED', 'ANALYZING', 'ANALYZED', 'FAILED');

-- CreateEnum
CREATE TYPE "MeetingResult" AS ENUM ('EM_NEGOCIACAO', 'GANHA', 'PERDIDA');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "companyPositioning" TEXT,
    "companyValueProp" TEXT,
    "companyDifferentials" TEXT,
    "companyAuthority" TEXT,
    "companyDelivery" TEXT,
    "icpProfile" TEXT,
    "icpRevenue" TEXT,
    "icpStructure" TEXT,
    "icpMoment" TEXT,
    "icpPains" TEXT,
    "icpDesires" TEXT,
    "icpFears" TEXT,
    "icpGoodFitSigns" TEXT,
    "icpBadFitSigns" TEXT,
    "scriptOpening" TEXT,
    "scriptDiagnosis" TEXT,
    "scriptKeyQuestions" TEXT,
    "scriptQualification" TEXT,
    "scriptPresentation" TEXT,
    "scriptOffer" TEXT,
    "scriptObjections" TEXT,
    "scriptClosing" TEXT,
    "scriptNextStep" TEXT,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "skillId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "targetPublic" TEXT,
    "problemsSolved" TEXT,
    "deliverables" TEXT,
    "timeline" TEXT,
    "price" TEXT,
    "conditions" TEXT,
    "guarantees" TEXT,
    "limitations" TEXT,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Objection" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "recommendedReply" TEXT,

    CONSTRAINT "Objection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Meeting" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "productId" TEXT,
    "title" TEXT NOT NULL,
    "status" "MeetingStatus" NOT NULL DEFAULT 'UPLOADED',
    "result" "MeetingResult" NOT NULL DEFAULT 'EM_NEGOCIACAO',
    "sourceType" TEXT NOT NULL,
    "filePath" TEXT,
    "rawTranscript" TEXT,
    "diarizedTranscript" JSONB,
    "analysis" JSONB,
    "errorMessage" TEXT,

    CONSTRAINT "Meeting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- AddForeignKey
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Objection" ADD CONSTRAINT "Objection_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
