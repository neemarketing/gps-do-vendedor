"use client";

import { useState } from "react";
import { createMeeting } from "@/app/(app)/meetings/actions";

type SkillOption = {
  id: string;
  name: string;
  products: { id: string; name: string }[];
};

export default function MeetingForm({ skills }: { skills: SkillOption[] }) {
  const [skillId, setSkillId] = useState(skills[0]?.id ?? "");
  const [sourceType, setSourceType] = useState<"audio" | "video" | "transcript">("audio");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSkill = skills.find((s) => s.id === skillId);

  return (
    <form
      action={async (formData) => {
        setError(null);
        setPending(true);
        try {
          await createMeeting(formData);
        } catch (e) {
          const digest = (e as { digest?: string })?.digest ?? "";
          if (!digest.startsWith("NEXT_REDIRECT")) {
            setError(e instanceof Error ? e.message : "Erro inesperado.");
            setPending(false);
          }
        }
      }}
      className="space-y-5"
    >
      <div>
        <label className="mb-1 block text-sm text-slate-300">Título da reunião</label>
        <input
          name="title"
          required
          placeholder="Ex: Reunião com Empresa X — 06/08"
          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm text-slate-300">Skill Comercial</label>
          <select
            name="skillId"
            value={skillId}
            onChange={(e) => setSkillId(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          >
            {skills.length === 0 && <option value="">Nenhuma skill cadastrada</option>}
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm text-slate-300">Produto vendido</label>
          <select
            name="productId"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          >
            <option value="">Não especificado</option>
            {selectedSkill?.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm text-slate-300">O que você está enviando?</label>
        <div className="flex gap-3">
          {(["audio", "video", "transcript"] as const).map((type) => (
            <button
              type="button"
              key={type}
              onClick={() => setSourceType(type)}
              className={`rounded-lg border px-4 py-2 text-sm ${
                sourceType === type
                  ? "border-emerald-500 bg-emerald-600/20 text-emerald-300"
                  : "border-slate-700 text-slate-300"
              }`}
            >
              {type === "audio" ? "Áudio" : type === "video" ? "Vídeo" : "Transcrição (texto)"}
            </button>
          ))}
        </div>
        <input type="hidden" name="sourceType" value={sourceType} />
      </div>

      {sourceType === "transcript" ? (
        <div>
          <label className="mb-1 block text-sm text-slate-300">
            Cole a transcrição da reunião
          </label>
          <textarea
            name="transcriptText"
            rows={10}
            placeholder="Vendedor: ...\nCliente: ..."
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-emerald-500"
          />
        </div>
      ) : (
        <div>
          <label className="mb-1 block text-sm text-slate-300">
            Arquivo de {sourceType === "audio" ? "áudio" : "vídeo"}
          </label>
          <input
            type="file"
            name="file"
            accept={sourceType === "audio" ? "audio/*" : "video/*"}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white file:mr-3 file:rounded file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-white"
          />
        </div>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={pending || skills.length === 0}
        className="rounded-lg bg-emerald-600 px-5 py-2 font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
      >
        {pending ? "Enviando e analisando (pode levar alguns minutos)..." : "Enviar para análise"}
      </button>
    </form>
  );
}
