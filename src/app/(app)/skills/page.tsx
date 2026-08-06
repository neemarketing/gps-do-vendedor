import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function SkillsPage() {
  const skills = await prisma.skill.findMany({
    orderBy: { createdAt: "desc" },
    include: { products: true, _count: { select: { meetings: true } } },
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Skill Comercial</h1>
        <Link
          href="/skills/new"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500"
        >
          + Nova Skill
        </Link>
      </div>

      {skills.length === 0 && (
        <p className="text-slate-400">
          Nenhuma skill cadastrada ainda. Cadastre a empresa, o produto e o
          roteiro comercial que a IA vai usar como base para analisar as
          reuniões.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {skills.map((skill) => (
          <Link
            key={skill.id}
            href={`/skills/${skill.id}`}
            className="rounded-xl border border-slate-800 bg-slate-900 p-5 hover:border-emerald-600"
          >
            <h2 className="font-semibold">{skill.name}</h2>
            <p className="mt-1 text-sm text-slate-400">{skill.companyName}</p>
            <div className="mt-3 flex gap-4 text-xs text-slate-500">
              <span>{skill.products.length} produto(s)</span>
              <span>{skill._count.meetings} reunião(ões) analisada(s)</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
