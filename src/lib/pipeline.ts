import { prisma } from "@/lib/prisma";
import { transcribeAndDiarize } from "@/lib/transcription";
import { analyzeMeeting } from "@/lib/analysis";

export async function processMeeting(meetingId: string) {
  const meeting = await prisma.meeting.findUniqueOrThrow({
    where: { id: meetingId },
    include: { skill: { include: { objections: true } }, product: true },
  });

  try {
    await prisma.meeting.update({
      where: { id: meetingId },
      data: { status: "TRANSCRIBING" },
    });

    const { rawTranscript, diarized } = await transcribeAndDiarize({
      sourceType: meeting.sourceType,
      filePath: meeting.filePath,
      rawTranscript: meeting.rawTranscript,
    });

    await prisma.meeting.update({
      where: { id: meetingId },
      data: {
        status: "ANALYZING",
        rawTranscript,
        diarizedTranscript: diarized,
      },
    });

    const analysis = await analyzeMeeting({
      skill: meeting.skill,
      product: meeting.product,
      diarized,
      rawTranscript,
    });

    await prisma.meeting.update({
      where: { id: meetingId },
      data: {
        status: "ANALYZED",
        analysis,
      },
    });
  } catch (error) {
    await prisma.meeting.update({
      where: { id: meetingId },
      data: {
        status: "FAILED",
        errorMessage: error instanceof Error ? error.message : "Erro desconhecido.",
      },
    });
    throw error;
  }
}
