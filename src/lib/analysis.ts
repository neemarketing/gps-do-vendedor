import Anthropic from "@anthropic-ai/sdk";
import type { Skill, Product, Objection } from "@prisma/client";
import type { AnalysisReport, DiarizedTurn } from "./types";

let anthropic: Anthropic | undefined;
function getAnthropic() {
  if (!anthropic) anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return anthropic;
}

const SALES_STAGES = [
  "Abertura",
  "Rapport",
  "Diagnóstico",
  "Descoberta da dor",
  "Impacto",
  "Qualificação",
  "Apresentação da solução",
  "Oferta",
  "Tratamento de objeções",
  "Fechamento",
];

const THERMOMETER_CRITERIA = [
  { label: "Problema reconhecido", weight: 15 },
  { label: "Impacto reconhecido", weight: 15 },
  { label: "Desejo de mudança", weight: 10 },
  { label: "Urgência confirmada", weight: 15 },
  { label: "Fit com a solução", weight: 10 },
  { label: "Confiança construída", weight: 10 },
  { label: "Decisor confirmado", weight: 10 },
  { label: "Orçamento compatível", weight: 5 },
  { label: "Perguntas de compra", weight: 5 },
  { label: "Próximo passo aceito", weight: 5 },
];

const REPORT_TOOL = {
  name: "submit_replay_da_venda",
  description: "Envia o relatório estruturado de análise da reunião de vendas (Replay da Venda).",
  input_schema: {
    type: "object" as const,
    properties: {
      overallScore: { type: "number", description: "Nota geral de condução, 0-100" },
      overallSummary: { type: "string", description: "1-2 frases resumindo a condução da reunião" },
      stageScores: {
        type: "array",
        items: {
          type: "object",
          properties: {
            stage: { type: "string", enum: SALES_STAGES },
            score: { type: "number" },
          },
          required: ["stage", "score"],
        },
      },
      acertos: {
        type: "array",
        description: "Momentos de acerto na condução",
        items: {
          type: "object",
          properties: {
            timestamp: { type: "string", description: "mm:ss" },
            title: { type: "string" },
            quote: { type: "string" },
            explanation: { type: "string" },
            scoreImpact: { type: "number", description: "Impacto positivo na nota, ex: 8" },
          },
          required: ["timestamp", "title", "quote", "explanation", "scoreImpact"],
        },
      },
      erros: {
        type: "array",
        description: "Momentos de erro na condução",
        items: {
          type: "object",
          properties: {
            timestamp: { type: "string", description: "mm:ss" },
            title: { type: "string" },
            quote: { type: "string" },
            explanation: { type: "string" },
            scoreImpact: { type: "number", description: "Impacto negativo na nota, ex: -11" },
          },
          required: ["timestamp", "title", "quote", "explanation", "scoreImpact"],
        },
      },
      objections: {
        type: "array",
        items: {
          type: "object",
          properties: {
            label: { type: "string" },
            intensity: { type: "string", enum: ["baixa", "média", "alta"] },
            probableCause: { type: "string" },
            responseUsed: { type: "string" },
            responseUsedStyle: {
              type: "string",
              enum: ["investigativa", "defensiva", "evasiva", "assertiva", "não respondida"],
            },
            recommendedResponse: { type: "string" },
          },
          required: [
            "label",
            "intensity",
            "probableCause",
            "responseUsed",
            "responseUsedStyle",
            "recommendedResponse",
          ],
        },
      },
      thermometerCriteria: {
        type: "array",
        description: "Avaliação de cada um dos 10 critérios fixos do termômetro de fechamento",
        items: {
          type: "object",
          properties: {
            label: { type: "string", enum: THERMOMETER_CRITERIA.map((c) => c.label) },
            met: { type: "boolean" },
            justification: { type: "string" },
          },
          required: ["label", "met", "justification"],
        },
      },
      thermometerLabel: {
        type: "string",
        description: "Ex: 'Cliente frio', 'Cliente aquecido', 'Cliente pronto para decidir'",
      },
      offerReadinessIsRightMoment: { type: "boolean" },
      offerReadinessReasoning: { type: "string" },
      missingToDiscover: {
        type: "array",
        items: { type: "string" },
        description: "O que ainda falta descobrir",
      },
      nextMove: { type: "string", description: "Recomendação de próximo movimento" },
      evolutionPlan: {
        type: "array",
        items: { type: "string" },
        description: "Foco para a próxima reunião, 2-4 itens",
      },
      followUpSummary: { type: "string", description: "Resumo da reunião para follow-up ao cliente" },
      nextSteps: { type: "array", items: { type: "string" } },
    },
    required: [
      "overallScore",
      "overallSummary",
      "stageScores",
      "acertos",
      "erros",
      "objections",
      "thermometerCriteria",
      "thermometerLabel",
      "offerReadinessIsRightMoment",
      "offerReadinessReasoning",
      "missingToDiscover",
      "nextMove",
      "evolutionPlan",
      "followUpSummary",
      "nextSteps",
    ],
  },
};

function buildSkillContext(
  skill: Skill & { objections: Objection[] },
  product: Product | null
) {
  return `
# Empresa
Nome: ${skill.companyName}
Posicionamento: ${skill.companyPositioning ?? "-"}
Proposta de valor: ${skill.companyValueProp ?? "-"}
Diferenciais: ${skill.companyDifferentials ?? "-"}
Autoridade: ${skill.companyAuthority ?? "-"}
Processo de entrega: ${skill.companyDelivery ?? "-"}

# Produto vendido nesta reunião
${
  product
    ? `Nome: ${product.name}
Descrição: ${product.description ?? "-"}
Público: ${product.targetPublic ?? "-"}
Problemas resolvidos: ${product.problemsSolved ?? "-"}
Entregáveis: ${product.deliverables ?? "-"}
Prazos: ${product.timeline ?? "-"}
Preço: ${product.price ?? "-"}
Condições: ${product.conditions ?? "-"}
Garantias: ${product.guarantees ?? "-"}
Limitações: ${product.limitations ?? "-"}`
    : "Não informado."
}

# Cliente ideal (ICP)
Perfil: ${skill.icpProfile ?? "-"}
Faturamento: ${skill.icpRevenue ?? "-"}
Estrutura: ${skill.icpStructure ?? "-"}
Momento do negócio: ${skill.icpMoment ?? "-"}
Dores: ${skill.icpPains ?? "-"}
Desejos: ${skill.icpDesires ?? "-"}
Medos: ${skill.icpFears ?? "-"}
Sinais de bom fit: ${skill.icpGoodFitSigns ?? "-"}
Sinais de mau fit: ${skill.icpBadFitSigns ?? "-"}

# Roteiro comercial de referência
Abertura: ${skill.scriptOpening ?? "-"}
Diagnóstico: ${skill.scriptDiagnosis ?? "-"}
Perguntas essenciais: ${skill.scriptKeyQuestions ?? "-"}
Qualificação: ${skill.scriptQualification ?? "-"}
Apresentação: ${skill.scriptPresentation ?? "-"}
Oferta: ${skill.scriptOffer ?? "-"}
Tratamento de objeções: ${skill.scriptObjections ?? "-"}
Fechamento: ${skill.scriptClosing ?? "-"}
Próximo passo: ${skill.scriptNextStep ?? "-"}

# Banco de objeções conhecidas
${skill.objections.map((o) => `- ${o.label}${o.recommendedReply ? `: resposta recomendada -> ${o.recommendedReply}` : ""}`).join("\n") || "Nenhuma cadastrada."}
`.trim();
}

function formatTranscript(diarized: DiarizedTurn[], fallbackRaw: string) {
  if (diarized.length === 0) return fallbackRaw;
  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };
  return diarized
    .map((t) => `[${fmt(t.start)}] ${t.speaker.toUpperCase()}: ${t.text}`)
    .join("\n");
}

export async function analyzeMeeting(params: {
  skill: Skill & { objections: Objection[] };
  product: Product | null;
  diarized: DiarizedTurn[];
  rawTranscript: string;
}): Promise<AnalysisReport> {
  const skillContext = buildSkillContext(params.skill, params.product);
  const transcript = formatTranscript(params.diarized, params.rawTranscript);

  const message = await getAnthropic().messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 8000,
    system: `Você é o "GPS do Vendedor", um analista de vendas B2B sênior. Sua função é analisar a transcrição de UMA reunião comercial e produzir um relatório estruturado e honesto ("Replay da Venda"), no mesmo estilo de um técnico revisando uma partida.

Regras importantes:
- Baseie toda a análise SOMENTE no que está na transcrição e no contexto da empresa/produto/roteiro fornecido. Não invente falas.
- Cite trechos reais (ou paráfrases próximas) da transcrição como evidência, com o timestamp mais próximo disponível.
- Avalie CADA uma das 10 etapas de venda (Abertura, Rapport, Diagnóstico, Descoberta da dor, Impacto, Qualificação, Apresentação da solução, Oferta, Tratamento de objeções, Fechamento) com nota de 0 a 100 mesmo que a etapa tenha ocorrido de forma breve ou implícita.
- Para o termômetro de fechamento, avalie CADA um dos 10 critérios fixos como atendido (met=true) ou não (met=false), com justificativa curta baseada na transcrição.
- Identifique objeções reais levantadas pelo cliente (pode ser vazio se não houve).
- Seja crítico e específico nos erros — aponte o timestamp e o custo em pontos.
- O idioma de saída é português do Brasil.

Contexto da Skill Comercial (empresa, produto, ICP, roteiro de referência, banco de objeções):
${skillContext}`,
    tools: [REPORT_TOOL],
    tool_choice: { type: "tool", name: REPORT_TOOL.name },
    messages: [
      {
        role: "user",
        content: `Transcrição diarizada da reunião (VENDEDOR / CLIENTE, com timestamps aproximados em mm:ss):\n\n${transcript}\n\nAnalise esta reunião e envie o relatório estruturado via a ferramenta submit_replay_da_venda.`,
      },
    ],
  });

  const toolUse = message.content.find((b) => b.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("A IA não retornou um relatório estruturado.");
  }

  const raw = toolUse.input as {
    overallScore: number;
    overallSummary: string;
    stageScores: { stage: string; score: number }[];
    acertos: AnalysisReport["acertos"];
    erros: AnalysisReport["erros"];
    objections: AnalysisReport["objections"];
    thermometerCriteria: { label: string; met: boolean; justification: string }[];
    thermometerLabel: string;
    offerReadinessIsRightMoment: boolean;
    offerReadinessReasoning: string;
    missingToDiscover: string[];
    nextMove: string;
    evolutionPlan: string[];
    followUpSummary: string;
    nextSteps: string[];
  };

  const criteriaByLabel = new Map(raw.thermometerCriteria.map((c) => [c.label, c]));
  const criteria = THERMOMETER_CRITERIA.map((c) => {
    const found = criteriaByLabel.get(c.label);
    return {
      label: c.label,
      weight: c.weight,
      met: found?.met ?? false,
      justification: found?.justification ?? "",
    };
  });
  const thermometerScore = criteria.reduce((sum, c) => sum + (c.met ? c.weight : 0), 0);

  return {
    overallScore: raw.overallScore,
    overallSummary: raw.overallSummary,
    stageScores: raw.stageScores,
    acertos: raw.acertos,
    erros: raw.erros,
    objections: raw.objections,
    thermometer: {
      score: thermometerScore,
      label: raw.thermometerLabel,
      criteria,
    },
    offerReadiness: {
      isRightMoment: raw.offerReadinessIsRightMoment,
      reasoning: raw.offerReadinessReasoning,
    },
    missingToDiscover: raw.missingToDiscover,
    nextMove: raw.nextMove,
    evolutionPlan: raw.evolutionPlan,
    followUpSummary: raw.followUpSummary,
    nextSteps: raw.nextSteps,
  };
}
