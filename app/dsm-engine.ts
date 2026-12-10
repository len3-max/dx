// DSM-5-TR 진단기준 판정 엔진.
// 입력은 앱의 form 값(문자열 맵)이고, 기준마다 충족 / 미충족 / 확인 필요를 계산합니다.

import {
  DSM_DISORDERS,
  DSM_DURATIONS,
  DSM_FACTS,
  DSM_SYMPTOMS,
  type DsmCriterion,
  type DsmDisorder,
  type DsmFactKey,
  type DsmItem,
  type DsmSymptomKey,
} from "./dsm-data";

export type DsmStatus = "met" | "notmet" | "unknown";
/** 답이 어디서 왔는지: 직접 입력(manual), 주호소 증상(symptom), 공통 확인 사항(fact), 지속 기간(duration) */
export type DsmSource = "manual" | "symptom" | "fact" | "duration";

export type DsmItemResult = { item: DsmItem; status: DsmStatus; source?: DsmSource };

export type DsmCriterionResult = {
  criterion: DsmCriterion;
  status: DsmStatus;
  source?: DsmSource;
  items?: DsmItemResult[];
  metCount?: number;
  min?: number;
  minReason?: string;
};

export type DsmDisorderResult = {
  disorder: DsmDisorder;
  status: DsmStatus;
  criteria: DsmCriterionResult[];
  met: number;
  notMet: number;
  unknown: number;
  /** 이 진단과 연결된 주호소 증상 중 선택된 것 */
  matchedSymptoms: DsmSymptomKey[];
  /** 임상가가 직접 답한 항목이 있는지 */
  touched: boolean;
  /** 공통 기준(원인 배제·기능 손상)을 뺀 그 진단 고유 기준의 집계 */
  core: { total: number; met: number; unknown: number; notMet: number };
  /** 공통 기준의 집계 */
  shared: { total: number; met: number };
  /** 일치 증상이 1개 이하이고 직접 다루지도 않은 약한 후보 */
  weak: boolean;
};

type Form = Record<string, string | undefined>;

export const symptomKey = (key: DsmSymptomKey) => `dsmSym_${key}`;
export const factKey = (key: DsmFactKey) => `dsmFact_${key}`;
export const criterionKey = (code: string, criterionId: string) => `dsm_${code}_${criterionId}`;
export const itemKey = (code: string, criterionId: string, itemId: string) => `dsm_${code}_${criterionId}_${itemId}`;
export const markKey = (code: string) => `dsmMark_${code}`;
export const DURATION_KEY = "dsmDuration";
export const DSM_NOTE_KEY = "dsmNote";

const manual = (form: Form, key: string): DsmStatus | undefined => {
  const value = form[key];
  return value === "met" || value === "notmet" ? value : undefined;
};

const hasSymptom = (form: Form, key: DsmSymptomKey) => form[symptomKey(key)] === "present";

const fromLinks = (form: Form, symptoms?: DsmSymptomKey[], fact?: DsmFactKey): { status: DsmStatus; source?: DsmSource } => {
  if (symptoms?.some((key) => hasSymptom(form, key))) return { status: "met", source: "symptom" };
  if (fact) {
    const value = form[factKey(fact)];
    if (value === "present") return { status: "met", source: "fact" };
    if (value === "absent") return { status: "notmet", source: "fact" };
  }
  return { status: "unknown" };
};

const evaluateDuration = (form: Form, minDays: number, maxDays = Infinity): DsmStatus => {
  const bin = DSM_DURATIONS.find((duration) => duration.key === form[DURATION_KEY]);
  if (!bin) return "unknown";
  if (bin.min >= minDays && bin.max <= maxDays) return "met";
  if (bin.max <= minDays || bin.min >= maxDays) return "notmet";
  return "unknown";
};

const evaluateCriterion = (form: Form, code: string, criterion: DsmCriterion): DsmCriterionResult => {
  const override = manual(form, criterionKey(code, criterion.id));
  if (criterion.kind === "check") {
    if (override) return { criterion, status: override, source: "manual" };
    return { criterion, ...fromLinks(form, criterion.symptoms, criterion.fact) };
  }
  if (criterion.kind === "duration") {
    if (override) return { criterion, status: override, source: "manual" };
    const status = evaluateDuration(form, criterion.minDays, criterion.maxDays);
    return { criterion, status, source: status === "unknown" ? undefined : "duration" };
  }

  const items: DsmItemResult[] = criterion.items.map((item) => {
    const answer = manual(form, itemKey(code, criterion.id, item.id));
    if (answer) return { item, status: answer, source: "manual" };
    return { item, ...fromLinks(form, item.symptoms, item.fact) };
  });
  const adjusted = criterion.minFn?.((key) => hasSymptom(form, key));
  const min = adjusted?.min ?? criterion.min;
  const metCount = items.filter((result) => result.status === "met").length;
  const notMetCount = items.filter((result) => result.status === "notmet").length;
  const required = criterion.requireOneOf
    ? items.filter((result) => criterion.requireOneOf?.includes(result.item.id))
    : [];
  const requiredMet = !criterion.requireOneOf || required.some((result) => result.status === "met");
  const requiredImpossible = Boolean(criterion.requireOneOf) && required.every((result) => result.status === "notmet");

  let status: DsmStatus = "unknown";
  if (override) status = override;
  else if (metCount >= min && requiredMet) status = "met";
  else if (items.length - notMetCount < min || requiredImpossible) status = "notmet";

  return { criterion, status, source: override ? "manual" : undefined, items, metCount, min, minReason: adjusted?.reason };
};

const linkedSymptoms = (disorder: DsmDisorder): DsmSymptomKey[] => {
  const keys = new Set<DsmSymptomKey>();
  for (const criterion of disorder.criteria) {
    if (criterion.kind === "check") criterion.symptoms?.forEach((key) => keys.add(key));
    if (criterion.kind === "count") criterion.items.forEach((item) => item.symptoms?.forEach((key) => keys.add(key)));
  }
  return [...keys];
};

const LINKED_SYMPTOMS = new Map(DSM_DISORDERS.map((disorder) => [disorder.code, linkedSymptoms(disorder)]));

export const evaluateDisorder = (form: Form, disorder: DsmDisorder): DsmDisorderResult => {
  const criteria = disorder.criteria.map((criterion) => evaluateCriterion(form, disorder.code, criterion));
  const met = criteria.filter((result) => result.status === "met").length;
  const notMet = criteria.filter((result) => result.status === "notmet").length;
  const unknown = criteria.length - met - notMet;
  const status: DsmStatus = notMet > 0 ? "notmet" : unknown > 0 ? "unknown" : "met";
  const prefix = `dsm_${disorder.code}_`;
  const coreResults = criteria.filter((result) => !result.criterion.shared);
  const sharedResults = criteria.filter((result) => result.criterion.shared);
  const matchedSymptoms = (LINKED_SYMPTOMS.get(disorder.code) ?? []).filter((key) => hasSymptom(form, key));
  const touched = Object.keys(form).some((key) => key.startsWith(prefix) && Boolean(form[key])) || Boolean(form[markKey(disorder.code)]);
  return {
    disorder,
    status,
    criteria,
    met,
    notMet,
    unknown,
    matchedSymptoms,
    touched,
    core: {
      total: coreResults.length,
      met: coreResults.filter((result) => result.status === "met").length,
      unknown: coreResults.filter((result) => result.status === "unknown").length,
      notMet: coreResults.filter((result) => result.status === "notmet").length,
    },
    shared: { total: sharedResults.length, met: sharedResults.filter((result) => result.status === "met").length },
    weak: status !== "met" && !touched && matchedSymptoms.length <= 1,
  };
};

const STATUS_ORDER: Record<DsmStatus, number> = { met: 0, unknown: 1, notmet: 2 };

/** 선택한 증상과 관련 있거나 직접 다룬 진단만, 충족 → 확인 필요 → 미충족, 일치 증상이 많은 순으로 정렬합니다. */
export const rankDisorders = (form: Form, includeAll = false): DsmDisorderResult[] =>
  DSM_DISORDERS
    .map((disorder) => evaluateDisorder(form, disorder))
    .filter((result) => includeAll || result.matchedSymptoms.length > 0 || result.touched)
    .sort((a, b) =>
      Number(a.weak) - Number(b.weak)
      || STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
      || b.matchedSymptoms.length - a.matchedSymptoms.length
      || b.core.met / Math.max(b.core.total, 1) - a.core.met / Math.max(a.core.total, 1)
      || a.notMet - b.notMet);

/** 접힌 카드와 요약에 쓰는 기준 이름: 짧은 이름이 있으면 함께 보여 줍니다. */
export const criterionName = (criterion: DsmCriterion) =>
  criterion.short ? `${criterion.id} ${criterion.short}` : criterion.id;

export const STATUS_LABEL: Record<DsmStatus, string> = { met: "기준 충족", unknown: "확인 필요", notmet: "미충족" };

export const criterionText = (result: DsmCriterionResult) =>
  result.criterion.kind === "count" ? `${result.criterion.id}[${result.metCount}/${result.criterion.items.length}, ≥${result.min}]` : result.criterion.id;

/** 평가 기록 미리보기에 들어갈 줄들을 만듭니다. 입력이 없으면 빈 배열입니다. */
export const dsmSummaryLines = (form: Form): string[] => {
  const symptoms = DSM_SYMPTOMS.filter((symptom) => hasSymptom(form, symptom.key)).map((symptom) => symptom.label);
  const duration = DSM_DURATIONS.find((item) => item.key === form[DURATION_KEY])?.label;
  const facts = DSM_FACTS
    .filter((fact) => form[factKey(fact.key)])
    .map((fact) => `${fact.label} ${form[factKey(fact.key)] === "present" ? "(+)" : "(-)"}`);
  const results = rankDisorders(form);
  const name = (result: DsmDisorderResult) => `${result.disorder.name} (${result.disorder.icd})`;
  const marked = (mark: string) => results.filter((result) => form[markKey(result.disorder.code)] === mark).map(name);
  const diagnosed = marked("dx");
  const ruleOut = marked("ro");
  const met = results.filter((result) => result.status === "met")
    .map((result) => `${name(result)} - ${result.criteria.map(criterionText).join(", ")}`);
  // 확인 필요 진단은 직접 다뤘거나 일치 증상이 2개 이상인 것만 기록해 잡음을 줄입니다.
  const pending = results.filter((result) => result.status === "unknown" && (result.touched || result.matchedSymptoms.length >= 2))
    .map((result) => `${name(result)} - 미확인: ${result.criteria.filter((c) => c.status === "unknown").map((c) => criterionName(c.criterion)).join(", ")}`);
  const note = form[DSM_NOTE_KEY]?.trim();
  return [
    symptoms.length ? `- 주호소 증상: ${symptoms.join(", ")}` : undefined,
    duration ? `- 주 증상 지속 기간: ${duration}` : undefined,
    facts.length ? `- 공통 확인: ${facts.join(", ")}` : undefined,
    diagnosed.length ? `- 임상 진단: ${diagnosed.join(", ")}` : undefined,
    ruleOut.length ? `- R/O: ${ruleOut.join(", ")}` : undefined,
    ...(met.length ? ["- 기준 충족:", ...met.map((line) => `  · ${line}`)] : []),
    ...(pending.length ? ["- 확인 필요:", ...pending.map((line) => `  · ${line}`)] : []),
    note ? `- 메모: ${note}` : undefined,
  ].filter((line): line is string => Boolean(line));
};
