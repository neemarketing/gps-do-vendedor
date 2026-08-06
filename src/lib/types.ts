export type Speaker = "vendedor" | "cliente" | "desconhecido";

export type DiarizedTurn = {
  speaker: Speaker;
  start: number; // seconds
  end: number; // seconds
  text: string;
};

export type StageScore = {
  stage: string;
  score: number; // 0-100
};

export type Highlight = {
  timestamp: string; // mm:ss
  title: string;
  quote: string;
  explanation: string;
  scoreImpact: number; // positive for acertos, negative for erros
};

export type ObjectionAnalysis = {
  label: string;
  intensity: "baixa" | "média" | "alta";
  probableCause: string;
  responseUsed: string;
  responseUsedStyle: "investigativa" | "defensiva" | "evasiva" | "assertiva" | "não respondida";
  recommendedResponse: string;
};

export type ThermometerCriterion = {
  label: string;
  weight: number;
  met: boolean;
  justification: string;
};

export type AnalysisReport = {
  overallScore: number; // 0-100
  overallSummary: string;
  stageScores: StageScore[];
  acertos: Highlight[];
  erros: Highlight[];
  objections: ObjectionAnalysis[];
  thermometer: {
    score: number; // 0-100
    label: string;
    criteria: ThermometerCriterion[];
  };
  offerReadiness: {
    isRightMoment: boolean;
    reasoning: string;
  };
  missingToDiscover: string[];
  nextMove: string;
  evolutionPlan: string[];
  followUpSummary: string;
  nextSteps: string[];
};
