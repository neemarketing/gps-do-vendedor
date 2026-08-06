"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

export async function createSkill(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Não autenticado");

  const name = formData.get("name");
  const companyName = formData.get("companyName");
  if (typeof name !== "string" || !name.trim()) throw new Error("Nome da skill é obrigatório");
  if (typeof companyName !== "string" || !companyName.trim())
    throw new Error("Nome da empresa é obrigatório");

  const skill = await prisma.skill.create({
    data: {
      name,
      companyName,
      createdById: session.user.id,
      companyPositioning: str(formData, "companyPositioning"),
      companyValueProp: str(formData, "companyValueProp"),
      companyDifferentials: str(formData, "companyDifferentials"),
      companyAuthority: str(formData, "companyAuthority"),
      companyDelivery: str(formData, "companyDelivery"),
      icpProfile: str(formData, "icpProfile"),
      icpRevenue: str(formData, "icpRevenue"),
      icpStructure: str(formData, "icpStructure"),
      icpMoment: str(formData, "icpMoment"),
      icpPains: str(formData, "icpPains"),
      icpDesires: str(formData, "icpDesires"),
      icpFears: str(formData, "icpFears"),
      icpGoodFitSigns: str(formData, "icpGoodFitSigns"),
      icpBadFitSigns: str(formData, "icpBadFitSigns"),
      scriptOpening: str(formData, "scriptOpening"),
      scriptDiagnosis: str(formData, "scriptDiagnosis"),
      scriptKeyQuestions: str(formData, "scriptKeyQuestions"),
      scriptQualification: str(formData, "scriptQualification"),
      scriptPresentation: str(formData, "scriptPresentation"),
      scriptOffer: str(formData, "scriptOffer"),
      scriptObjections: str(formData, "scriptObjections"),
      scriptClosing: str(formData, "scriptClosing"),
      scriptNextStep: str(formData, "scriptNextStep"),
    },
  });

  redirect(`/skills/${skill.id}`);
}

export async function updateSkill(skillId: string, formData: FormData) {
  await auth();

  const name = formData.get("name");
  const companyName = formData.get("companyName");
  if (typeof name !== "string" || !name.trim()) throw new Error("Nome da skill é obrigatório");
  if (typeof companyName !== "string" || !companyName.trim())
    throw new Error("Nome da empresa é obrigatório");

  await prisma.skill.update({
    where: { id: skillId },
    data: {
      name,
      companyName,
      companyPositioning: str(formData, "companyPositioning"),
      companyValueProp: str(formData, "companyValueProp"),
      companyDifferentials: str(formData, "companyDifferentials"),
      companyAuthority: str(formData, "companyAuthority"),
      companyDelivery: str(formData, "companyDelivery"),
      icpProfile: str(formData, "icpProfile"),
      icpRevenue: str(formData, "icpRevenue"),
      icpStructure: str(formData, "icpStructure"),
      icpMoment: str(formData, "icpMoment"),
      icpPains: str(formData, "icpPains"),
      icpDesires: str(formData, "icpDesires"),
      icpFears: str(formData, "icpFears"),
      icpGoodFitSigns: str(formData, "icpGoodFitSigns"),
      icpBadFitSigns: str(formData, "icpBadFitSigns"),
      scriptOpening: str(formData, "scriptOpening"),
      scriptDiagnosis: str(formData, "scriptDiagnosis"),
      scriptKeyQuestions: str(formData, "scriptKeyQuestions"),
      scriptQualification: str(formData, "scriptQualification"),
      scriptPresentation: str(formData, "scriptPresentation"),
      scriptOffer: str(formData, "scriptOffer"),
      scriptObjections: str(formData, "scriptObjections"),
      scriptClosing: str(formData, "scriptClosing"),
      scriptNextStep: str(formData, "scriptNextStep"),
    },
  });

  revalidatePath(`/skills/${skillId}`);
}

export async function addProduct(skillId: string, formData: FormData) {
  await auth();
  const name = formData.get("name");
  if (typeof name !== "string" || !name.trim()) throw new Error("Nome do produto é obrigatório");

  await prisma.product.create({
    data: {
      skillId,
      name,
      description: str(formData, "description"),
      targetPublic: str(formData, "targetPublic"),
      problemsSolved: str(formData, "problemsSolved"),
      deliverables: str(formData, "deliverables"),
      timeline: str(formData, "timeline"),
      price: str(formData, "price"),
      conditions: str(formData, "conditions"),
      guarantees: str(formData, "guarantees"),
      limitations: str(formData, "limitations"),
    },
  });

  revalidatePath(`/skills/${skillId}`);
}

export async function deleteProduct(skillId: string, productId: string) {
  await auth();
  await prisma.product.delete({ where: { id: productId } });
  revalidatePath(`/skills/${skillId}`);
}

export async function addObjection(skillId: string, formData: FormData) {
  await auth();
  const label = formData.get("label");
  if (typeof label !== "string" || !label.trim()) throw new Error("Objeção é obrigatória");

  await prisma.objection.create({
    data: {
      skillId,
      label,
      recommendedReply: str(formData, "recommendedReply"),
    },
  });

  revalidatePath(`/skills/${skillId}`);
}

export async function deleteObjection(skillId: string, objectionId: string) {
  await auth();
  await prisma.objection.delete({ where: { id: objectionId } });
  revalidatePath(`/skills/${skillId}`);
}
