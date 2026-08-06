import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { AnalysisReport } from "@/lib/types";

export default async function DashboardPage() {
  const [skillCount, meetings] = await Promise.all([
    prisma.skill.count(),
    prisma.meeting.findMany({
      orderBy: { createdAt: "desc" },
      include: { skill: true },
    }),
  ]);

  const analyzed = meetings.filter((m) => m.status === "ANALYZED" && m.analysis);
  const avgScore = analyzed.length
    ? Math.round(
        analyzed.reduce(
          (sum, m) => sum + (m.analysis as unknown as AnalysisReport).overallScore,
          0
        ) / analyzed.length
      )
    : null;

  const closed = meetings.filter((m) => m.result !== "EM_NEGOCIACAO");
  const won = meetings.filter((m) => m.result === "GANHA");
  const conversion = closed.length ? Math.round((won.length / closed.length) * 100) : null;

  const recent = meetings.slice(0, 5);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Skills cadastradas" value={skillCount} />
        <StatCard label="Reuniões analisadas" value={analyzed.length} />
        <StatCard label="Nota média de condução" value={avgScore !== null ? `${avgScore}/100` : "-"} />
        <StatCard label="Conversão (reuniões fechadas)" value={conversion !== null ? `${conversion}%` : "-"} />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-emerald-400">Reuniões recentes</h2>
          <Link href="/meetings" className="text-sm text-slate-400 hover:text-white">
            Ver todas
          </Link>
        </div>

        {recent.length === 0 ? (
          <p className="text-sm text-slate-400">
            Nenhuma reunião ainda.{" "}
            <Link href="/meetings/new" className="text-emerald-400 underline">
              Envie a primeira
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-2">
            {recent.map((m) => (
              <Link
                key={m.id}
                href={`/meetings/${m.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 p-4 hover:border-emerald-600"
              >
                <div>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-sm text-slate-400">{m.skill.name}</p>
                </div>
                {m.status === "ANALYZED" && m.analysis && (
                  <span className="font-semibold">
                    {(m.analysis as unknown as AnalysisReport).overallScore}/100
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}
