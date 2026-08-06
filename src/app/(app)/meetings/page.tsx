import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { AnalysisReport } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  UPLOADED: "Enviada",
  TRANSCRIBING: "Transcrevendo...",
  TRANSCRIBED: "Transcrita",
  ANALYZING: "Analisando...",
  ANALYZED: "Analisada",
  FAILED: "Falhou",
};

const RESULT_LABEL: Record<string, string> = {
  EM_NEGOCIACAO: "Em negociação",
  GANHA: "Ganha",
  PERDIDA: "Perdida",
};

const RESULT_COLOR: Record<string, string> = {
  EM_NEGOCIACAO: "text-amber-400",
  GANHA: "text-emerald-400",
  PERDIDA: "text-red-400",
};

export default async function MeetingsPage() {
  const meetings = await prisma.meeting.findMany({
    orderBy: { createdAt: "desc" },
    include: { skill: true, product: true },
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Histórico de Reuniões</h1>
        <Link
          href="/meetings/new"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500"
        >
          + Nova Análise
        </Link>
      </div>

      {meetings.length === 0 && (
        <p className="text-slate-400">Nenhuma reunião analisada ainda.</p>
      )}

      <div className="space-y-3">
        {meetings.map((m) => {
          const analysis = m.analysis as unknown as AnalysisReport | null;
          return (
            <Link
              key={m.id}
              href={`/meetings/${m.id}`}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-emerald-600"
            >
              <div>
                <p className="font-medium">{m.title}</p>
                <p className="text-sm text-slate-400">
                  {m.skill.name}
                  {m.product ? ` · ${m.product.name}` : ""} ·{" "}
                  {m.createdAt.toLocaleDateString("pt-BR")}
                </p>
              </div>
              <div className="flex items-center gap-4">
                {analysis && (
                  <span className="text-lg font-semibold">{analysis.overallScore}/100</span>
                )}
                <span className={`text-sm ${RESULT_COLOR[m.result]}`}>
                  {RESULT_LABEL[m.result]}
                </span>
                <span className="text-xs text-slate-500">{STATUS_LABEL[m.status]}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
