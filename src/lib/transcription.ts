import OpenAI, { toFile } from "openai";
import Anthropic from "@anthropic-ai/sdk";
import path from "path";
import { readStoredFile } from "./storage";
import type { DiarizedTurn } from "./types";

let openai: OpenAI | undefined;
function getOpenAI() {
  if (!openai) openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return openai;
}

let anthropic: Anthropic | undefined;
function getAnthropic() {
  if (!anthropic) anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return anthropic;
}

type WhisperSegment = { start: number; end: number; text: string };

async function transcribeAudioFile(filePathOrUrl: string): Promise<WhisperSegment[]> {
  const buffer = await readStoredFile(filePathOrUrl);
  const filename = path.basename(filePathOrUrl.split("?")[0]) || "audio";

  const response = await getOpenAI().audio.transcriptions.create({
    file: await toFile(buffer, filename),
    model: "whisper-1",
    response_format: "verbose_json",
  });

  // The SDK types verbose_json loosely; segments carry start/end/text.
  const segments = (response as unknown as { segments?: WhisperSegment[] }).segments;
  if (segments && segments.length > 0) {
    return segments.map((s) => ({ start: s.start, end: s.end, text: s.text.trim() }));
  }

  // Fallback: no segment-level data, treat the whole transcript as one block.
  return [{ start: 0, end: 0, text: (response as unknown as { text: string }).text }];
}

/**
 * Whisper doesn't return speaker labels. We approximate diarization by asking
 * Claude to split the timestamped transcript into Vendedor/Cliente turns based
 * on conversational cues (questions, answers, tone, pitch language). This is a
 * heuristic, not acoustic diarization — documented as an MVP limitation.
 */
async function assistedDiarization(segments: WhisperSegment[]): Promise<DiarizedTurn[]> {
  const transcriptWithTimestamps = segments
    .map((s) => `[${formatTime(s.start)} - ${formatTime(s.end)}] ${s.text}`)
    .join("\n");

  const message = await getAnthropic().messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 8000,
    system:
      "Você é um assistente que separa uma transcrição de reunião comercial (sem rótulos de falante) em turnos de fala entre VENDEDOR e CLIENTE. Use pistas conversacionais: quem pergunta e conduz normalmente é o vendedor; quem responde sobre a própria empresa/dor normalmente é o cliente. Quando não tiver certeza, use 'desconhecido'. Preserve os timestamps originais dos segmentos, agrupando segmentos consecutivos do mesmo falante em um único turno.",
    messages: [
      {
        role: "user",
        content: `Transcrição com timestamps:\n\n${transcriptWithTimestamps}\n\nRetorne APENAS um JSON array (sem markdown, sem comentários) no formato: [{"speaker": "vendedor"|"cliente"|"desconhecido", "start": number, "end": number, "text": string}]. "start" e "end" são segundos (números).`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return [];

  const jsonMatch = textBlock.text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) return [];

  try {
    return JSON.parse(jsonMatch[0]) as DiarizedTurn[];
  } catch {
    return [];
  }
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

export async function transcribeAndDiarize(input: {
  sourceType: string;
  filePath: string | null;
  rawTranscript: string | null;
}): Promise<{ rawTranscript: string; diarized: DiarizedTurn[] }> {
  if (input.sourceType === "transcript") {
    const text = input.rawTranscript ?? "";
    const diarized = await assistedDiarization([{ start: 0, end: 0, text }]);
    return { rawTranscript: text, diarized };
  }

  if (!input.filePath) throw new Error("Arquivo de áudio/vídeo não encontrado.");

  const segments = await transcribeAudioFile(input.filePath);
  const rawTranscript = segments.map((s) => s.text).join(" ");
  const diarized = await assistedDiarization(segments);

  return { rawTranscript, diarized };
}
