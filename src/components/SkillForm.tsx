type Field = {
  name: string;
  label: string;
  placeholder?: string;
  textarea?: boolean;
};

const section = (title: string, fields: Field[]) => ({ title, fields });

const SECTIONS = [
  section("Empresa", [
    { name: "companyName", label: "Nome da empresa" },
    { name: "companyPositioning", label: "Posicionamento", textarea: true },
    { name: "companyValueProp", label: "Proposta de valor", textarea: true },
    { name: "companyDifferentials", label: "Diferenciais", textarea: true },
    { name: "companyAuthority", label: "Autoridade", textarea: true },
    { name: "companyDelivery", label: "Processo de entrega", textarea: true },
  ]),
  section("Cliente ideal", [
    { name: "icpProfile", label: "Perfil", textarea: true },
    { name: "icpRevenue", label: "Faturamento" },
    { name: "icpStructure", label: "Estrutura", textarea: true },
    { name: "icpMoment", label: "Momento do negócio", textarea: true },
    { name: "icpPains", label: "Dores", textarea: true },
    { name: "icpDesires", label: "Desejos", textarea: true },
    { name: "icpFears", label: "Medos", textarea: true },
    { name: "icpGoodFitSigns", label: "Sinais de bom fit", textarea: true },
    { name: "icpBadFitSigns", label: "Sinais de mau fit", textarea: true },
  ]),
  section("Roteiro comercial", [
    { name: "scriptOpening", label: "Abertura", textarea: true },
    { name: "scriptDiagnosis", label: "Diagnóstico", textarea: true },
    { name: "scriptKeyQuestions", label: "Perguntas essenciais", textarea: true },
    { name: "scriptQualification", label: "Qualificação", textarea: true },
    { name: "scriptPresentation", label: "Apresentação", textarea: true },
    { name: "scriptOffer", label: "Oferta", textarea: true },
    { name: "scriptObjections", label: "Objeções (abordagem geral)", textarea: true },
    { name: "scriptClosing", label: "Fechamento", textarea: true },
    { name: "scriptNextStep", label: "Próximo passo", textarea: true },
  ]),
];

export default function SkillForm({
  action,
  defaultValues,
  submitLabel,
}: {
  action: (formData: FormData) => void;
  defaultValues?: Record<string, unknown>;
  submitLabel: string;
}) {
  const val = (key: string) => {
    const value = defaultValues?.[key];
    return typeof value === "string" ? value : "";
  };

  return (
    <form action={action} className="space-y-8">
      <div>
        <label className="mb-1 block text-sm text-slate-300">
          Nome da Skill (ex: &quot;Consultoria de Tráfego Pago&quot;)
        </label>
        <input
          name="name"
          defaultValue={val("name")}
          required
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
        />
      </div>

      {SECTIONS.map((sec) => (
        <fieldset key={sec.title} className="rounded-xl border border-slate-800 p-5">
          <legend className="px-2 text-sm font-semibold text-emerald-400">
            {sec.title}
          </legend>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sec.fields.map((f) => (
              <div key={f.name} className={f.textarea ? "md:col-span-2" : ""}>
                <label className="mb-1 block text-sm text-slate-300">{f.label}</label>
                {f.textarea ? (
                  <textarea
                    name={f.name}
                    defaultValue={val(f.name)}
                    rows={2}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
                  />
                ) : (
                  <input
                    name={f.name}
                    defaultValue={val(f.name)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
                  />
                )}
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      <button
        type="submit"
        className="rounded-lg bg-emerald-600 px-5 py-2 font-medium text-white hover:bg-emerald-500"
      >
        {submitLabel}
      </button>
    </form>
  );
}
