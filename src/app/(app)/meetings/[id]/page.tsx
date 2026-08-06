import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { AnalysisReport } from "@/lib/types";
import { setMeetingResult, reprocessMeeting } from "../actions";

// reprocessMeeting roda o pipeline completo de novo — mesma justificativa
// do maxDuration em meetings/new/page.tsx.
export const maxDuration = 300;

const RESULT_LABEL: Record<string, string> = {
  EM_NEGOCIACAO: "Em negociação",
  GANHA: "Ganha",
  PERDIDA: "Perdida",
};

function scoreColor(score: number) {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  return "text-red-400";
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-slate-300">{label}</span>
        <span className={scoreColor(score)}>{score}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-800">
        <div
          className={`h-2 rounded-full ${
            score >= 80 ? "bg-emerald-500" : score >= 60 ? "bg-amber-500" : "bg-red-500"
          }`}
          style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
        />
      </div>
    </div>
  );
}

export default async function MeetingReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const meeting = await prisma.meeting.findUnique({
    where: { id },
    include: { skill: true, product: true },
  });

  if (!meeting) notFound();

  const setResultWithId = setMeetingResult.bind(null, meeting.id);
  const reprocessWithId = reprocessMeeting.bind(null, meeting.id);

  if (meeting.status === "FAILED") {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-semibold">{meeting.title}</h1>
        <div className="rounded-xl border border-red-900 bg-red-950/40 p-5">
          <p className="font-medium text-red-300">A análise falhou.</p>
          <p className="mt-1 text-sm text-red-400">{meeting.errorMessage}</p>
          <form action={reprocessWithId} className="mt-4">
            <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500">
              Tentar novamente
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (meeting.status !== "ANALYZED" || !meeting.analysis) {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-semibold">{meeting.title}</h1>
        <p className="text-slate-400">
          Processando reunião ({meeting.status.toLowerCase()})... Atualize a
          página em instantes.
        </p>
      </div>
    );
  }

  const a = meeting.analysis as unknown as AnalysisReport;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{meeting.title}</h1>
          <p className="text-sm text-slate-400">
            {meeting.skill.name}
            {meeting.product ? ` · via ${meeting.skill.companyName}` : ""} ·{" "}
            {meeting.createdAt.toLocaleDateString("pt-BR")}
          </p>
        </div>
        <form action={setResultWithId} className="flex gap-2">
          <select
            name="result"
            defaultValue={meeting.result}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm"
          >
            {Object.entries(RESULT_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button className="rounded-lg border border-slate-700 px-3 py-2 text-sm hover:border-emerald-600">
            Salvar
          </button>
        </form>
      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <p className="text-sm uppercase tracking-wide text-slate-400">Nota de condução</p>
        <p className={`text-5xl font-bold ${scoreColor(a.overallScore)}`}>{a.overallScore}/100</p>
        <p className="mt-2 text-slate-300">{a.overallSummary}</p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-emerald-400">Pontuação por etapa</h2>
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 p-5 md:grid-cols-2">
          {a.stageScores.map((s) => (
            <ScoreBar key={s.stage} label={s.stage} score={s.score} />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold text-emerald-400">Acertos</h2>
          <div className="space-y-3">
            {a.acertos.length === 0 && <p className="text-sm text-slate-400">Nenhum acerto marcante identificado.</p>}
            {a.acertos.map((h, i) => (
              <div key={i} className="rounded-xl border border-emerald-900 bg-emerald-950/30 p-4">
                <div className="flex justify-between text-sm">
                  <span className="font-mono text-slate-400">{h.timestamp}</span>
                  <span className="font-medium text-emerald-400">+{h.scoreImpact}</span>
                </div>
                <p className="mt-1 font-medium">{h.title}</p>
                <p className="mt-1 text-sm italic text-slate-400">&ldquo;{h.quote}&rdquo;</p>
                <p className="mt-1 text-sm text-slate-300">{h.explanation}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-red-400">Erros</h2>
          <div className="space-y-3">
            {a.erros.length === 0 && <p className="text-sm text-slate-400">Nenhum erro relevante identificado.</p>}
            {a.erros.map((h, i) => (
              <div key={i} className="rounded-xl border border-red-900 bg-red-950/30 p-4">
                <div className="flex justify-between text-sm">
                  <span className="font-mono text-slate-400">{h.timestamp}</span>
                  <span className="font-medium text-red-400">{h.scoreImpact}</span>
                </div>
                <p className="mt-1 font-medium">{h.title}</p>
                <p className="mt-1 text-sm italic text-slate-400">&ldquo;{h.quote}&rdquo;</p>
                <p className="mt-1 text-sm text-slate-300">{h.explanation}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-emerald-400">Objeções</h2>
        {a.objections.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhuma objeção relevante levantada.</p>
        ) : (
          <div className="space-y-3">
            {a.objections.map((o, i) => (
              <div key={i} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{o.label}</p>
                  <span className="text-xs uppercase text-slate-400">Intensidade: {o.intensity}</span>
                </div>
                <p className="mt-1 text-sm text-slate-400">Causa provável: {o.probableCause}</p>
                <p className="mt-1 text-sm text-slate-300">
                  Resposta utilizada:{" "}
                  <span className="text-amber-400">{o.responseUsedStyle}</span> — {o.responseUsed}
                </p>
                <p className="mt-1 text-sm text-emerald-400">Recomendado: {o.recommendedResponse}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-emerald-400">Termômetro da venda</h2>
          <span className={`text-3xl font-bold ${scoreColor(a.thermometer.score)}`}>
            {a.thermometer.score}/100
          </span>
        </div>
        <p className="mb-4 text-slate-300">{a.thermometer.label}</p>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {a.thermometer.criteria.map((c) => (
            <div key={c.label} className="flex items-start gap-2 text-sm">
              <span className={c.met ? "text-emerald-400" : "text-slate-600"}>
                {c.met ? "✓" : "○"}
              </span>
              <div>
                <span className={c.met ? "text-slate-200" : "text-slate-500"}>
                  {c.label} ({c.weight}pts)
                </span>
                {c.justification && (
                  <p className="text-xs text-slate-500">{c.justification}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        className={`rounded-xl border p-5 ${
          a.offerReadiness.isRightMoment
            ? "border-emerald-900 bg-emerald-950/30"
            : "border-amber-900 bg-amber-950/30"
        }`}
      >
        <h2 className="mb-2 text-lg font-semibold">
          {a.offerReadiness.isRightMoment ? "É o momento da oferta" : "Ainda não é o momento da oferta"}
        </h2>
        <p className="text-sm text-slate-300">{a.offerReadiness.reasoning}</p>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-800 p-5">
          <h2 className="mb-3 text-lg font-semibold text-emerald-400">O que ainda falta descobrir</h2>
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-300">
            {a.missingToDiscover.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-800 p-5">
          <h2 className="mb-3 text-lg font-semibold text-emerald-400">Próximo movimento</h2>
          <p className="text-sm text-slate-300">{a.nextMove}</p>
        </section>
      </div>

      <section className="rounded-xl border border-slate-800 p-5">
        <h2 className="mb-3 text-lg font-semibold text-emerald-400">
          Plano de evolução — foco para a próxima reunião
        </h2>
        <ol className="list-inside list-decimal space-y-1 text-sm text-slate-300">
          {a.evolutionPlan.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-800 p-5">
          <h2 className="mb-3 text-lg font-semibold text-emerald-400">Resumo / follow-up</h2>
          <p className="text-sm text-slate-300">{a.followUpSummary}</p>
        </section>

        <section className="rounded-xl border border-slate-800 p-5">
          <h2 className="mb-3 text-lg font-semibold text-emerald-400">Próximos passos</h2>
          <ul className="list-inside list-disc space-y-1 text-sm text-slate-300">
            {a.nextSteps.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      </div>

      <details className="rounded-xl border border-slate-800 p-5">
        <summary className="cursor-pointer text-sm font-medium text-slate-300">
          Ver transcrição completa
        </summary>
        <pre className="mt-4 whitespace-pre-wrap text-sm text-slate-400">
          {meeting.rawTranscript}
        </pre>
      </details>
    </div>
  );
}
