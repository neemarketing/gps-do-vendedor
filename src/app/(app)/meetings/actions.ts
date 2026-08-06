"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";
import { processMeeting } from "@/lib/pipeline";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function createMeeting(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Não autenticado");

  const skillId = formData.get("skillId");
  const productId = formData.get("productId");
  const title = formData.get("title");
  const sourceType = formData.get("sourceType");

  if (typeof skillId !== "string" || !skillId) throw new Error("Selecione a Skill Comercial.");
  if (typeof title !== "string" || !title.trim()) throw new Error("Título é obrigatório.");
  if (sourceType !== "audio" && sourceType !== "video" && sourceType !== "transcript") {
    throw new Error("Tipo de origem inválido.");
  }

  let filePath: string | null = null;
  let rawTranscript: string | null = null;

  if (sourceType === "transcript") {
    const text = formData.get("transcriptText");
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("Cole a transcrição da reunião.");
    }
    rawTranscript = text;
  } else {
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      throw new Error("Selecione um arquivo de áudio ou vídeo.");
    }
    filePath = await saveUploadedFile(file);
  }

  const meeting = await prisma.meeting.create({
    data: {
      createdById: session.user.id,
      skillId,
      productId: typeof productId === "string" && productId ? productId : null,
      title,
      sourceType,
      filePath,
      rawTranscript,
      status: "UPLOADED",
    },
  });

  try {
    await processMeeting(meeting.id);
  } catch {
    // Erro já foi registrado no Meeting (status FAILED); seguimos para a página de detalhe.
  }

  redirect(`/meetings/${meeting.id}`);
}

export async function setMeetingResult(meetingId: string, formData: FormData) {
  await auth();
  const result = formData.get("result");
  if (result !== "EM_NEGOCIACAO" && result !== "GANHA" && result !== "PERDIDA") {
    throw new Error("Resultado inválido.");
  }
  await prisma.meeting.update({ where: { id: meetingId }, data: { result } });
  revalidatePath(`/meetings/${meetingId}`);
  revalidatePath("/meetings");
}

export async function reprocessMeeting(meetingId: string) {
  await auth();
  await processMeeting(meetingId);
  revalidatePath(`/meetings/${meetingId}`);
}
