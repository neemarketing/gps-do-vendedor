import Link from "next/link";
import { prisma } from "@/lib/prisma";
import MeetingForm from "@/components/MeetingForm";

// Transcrição + análise rodam de forma síncrona no upload; em produção na
// Vercel isso precisa de mais tempo que o padrão de 10s (plano Pro permite
// até 300s — no Hobby o teto é 60s mesmo configurando este valor).
export const maxDuration = 300;

export default async function NewMeetingPage() {
  const skills = await prisma.skill.findMany({
    orderBy: { createdAt: "desc" },
    include: { products: { select: { id: true, name: true } } },
  });

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Nova Análise de Reunião</h1>
      <p className="mb-6 text-sm text-slate-400">
        Envie o áudio, vídeo ou a transcrição da reunião. A IA vai transcrever,
        identificar as etapas da venda, dores, objeções e gerar o Replay da
        Venda completo.
      </p>

      {skills.length === 0 ? (
        <p className="text-slate-400">
          Você precisa cadastrar uma{" "}
          <Link href="/skills/new" className="text-emerald-400 underline">
            Skill Comercial
          </Link>{" "}
          antes de enviar uma reunião para análise.
        </p>
      ) : (
        <MeetingForm skills={skills} />
      )}
    </div>
  );
}
