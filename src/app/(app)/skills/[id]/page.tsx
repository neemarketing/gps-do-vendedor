import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import SkillForm from "@/components/SkillForm";
import {
  updateSkill,
  addProduct,
  deleteProduct,
  addObjection,
  deleteObjection,
} from "../actions";

export default async function SkillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const skill = await prisma.skill.findUnique({
    where: { id },
    include: { products: true, objections: true },
  });

  if (!skill) notFound();

  const updateSkillWithId = updateSkill.bind(null, skill.id);
  const addProductWithId = addProduct.bind(null, skill.id);
  const addObjectionWithId = addObjection.bind(null, skill.id);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-2xl font-semibold">{skill.name}</h1>
        <SkillForm
          action={updateSkillWithId}
          defaultValues={skill}
          submitLabel="Salvar alterações"
        />
      </div>

      <section className="rounded-xl border border-slate-800 p-5">
        <h2 className="mb-4 text-lg font-semibold text-emerald-400">Produtos</h2>

        <div className="mb-6 space-y-3">
          {skill.products.length === 0 && (
            <p className="text-sm text-slate-400">Nenhum produto cadastrado.</p>
          )}
          {skill.products.map((p) => (
            <div
              key={p.id}
              className="flex items-start justify-between rounded-lg border border-slate-800 bg-slate-900 p-4"
            >
              <div>
                <p className="font-medium">{p.name}</p>
                {p.price && (
                  <p className="text-sm text-slate-400">Preço: {p.price}</p>
                )}
                {p.description && (
                  <p className="mt-1 text-sm text-slate-400">{p.description}</p>
                )}
              </div>
              <form action={deleteProduct.bind(null, skill.id, p.id)}>
                <button className="text-xs text-red-400 hover:text-red-300">
                  Remover
                </button>
              </form>
            </div>
          ))}
        </div>

        <details className="rounded-lg border border-slate-800 p-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-300">
            + Adicionar produto
          </summary>
          <form action={addProductWithId} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <input name="name" placeholder="Nome" required className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <input name="price" placeholder="Preço" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="description" placeholder="Descrição" className="md:col-span-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="targetPublic" placeholder="Público" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="problemsSolved" placeholder="Problemas resolvidos" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="deliverables" placeholder="Entregáveis" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <input name="timeline" placeholder="Prazos" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="conditions" placeholder="Condições" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="guarantees" placeholder="Garantias" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="limitations" placeholder="Limitações" className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <button className="md:col-span-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500">
              Adicionar produto
            </button>
          </form>
        </details>
      </section>

      <section className="rounded-xl border border-slate-800 p-5">
        <h2 className="mb-4 text-lg font-semibold text-emerald-400">
          Banco de objeções
        </h2>

        <div className="mb-6 space-y-3">
          {skill.objections.length === 0 && (
            <p className="text-sm text-slate-400">Nenhuma objeção cadastrada.</p>
          )}
          {skill.objections.map((o) => (
            <div
              key={o.id}
              className="flex items-start justify-between rounded-lg border border-slate-800 bg-slate-900 p-4"
            >
              <div>
                <p className="font-medium">{o.label}</p>
                {o.recommendedReply && (
                  <p className="mt-1 text-sm text-slate-400">
                    Resposta recomendada: {o.recommendedReply}
                  </p>
                )}
              </div>
              <form action={deleteObjection.bind(null, skill.id, o.id)}>
                <button className="text-xs text-red-400 hover:text-red-300">
                  Remover
                </button>
              </form>
            </div>
          ))}
        </div>

        <details className="rounded-lg border border-slate-800 p-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-300">
            + Adicionar objeção
          </summary>
          <form action={addObjectionWithId} className="mt-4 space-y-3">
            <input name="label" placeholder="Ex: Está caro" required className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <textarea name="recommendedReply" placeholder="Resposta recomendada" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2" />
            <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-500">
              Adicionar objeção
            </button>
          </form>
        </details>
      </section>
    </div>
  );
}
