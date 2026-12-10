"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  DDX_CATEGORIES,
  DDX_CONDITIONS,
  DDX_RED_FLAGS,
  DDX_SYMPTOMS,
  DDX_WORKUP,
  type DdxCategory,
  type DdxSymptom,
} from "./differential-data";
import { DsmDiagnosis } from "./dsm-diagnosis";
import { ThemeToggle } from "./theme-toggle";
import { MSE_COMPARES, MSE_CONCEPTS, MSE_NOTES } from "./mse-learning";
import { SCALE_MSE_LINKS } from "./scale-mse";
import { dsmSummaryLines, markKey, rankDisorders } from "./dsm-engine";
import { DSM_DISORDERS, DSM_SYMPTOMS } from "./dsm-data";

type FormState = Record<string, string>;
type ScoreMap = Record<string, number | undefined>;
type ScaleProgress = {
  answered: number;
  count: number;
  total: number;
  started: boolean;
  complete: boolean;
};

const emptyScores = (items: Array<{ code: string }>): ScoreMap =>
  Object.fromEntries(items.map((item) => [item.code, undefined]));

const scaleProgress = (items: Array<{ code: string }>, scores: ScoreMap): ScaleProgress => {
  const answeredItems = items.filter((item) => scores[item.code] !== undefined);
  return {
    answered: answeredItems.length,
    count: items.length,
    total: answeredItems.reduce((total, item) => total + (scores[item.code] ?? 0), 0),
    started: answeredItems.length > 0,
    complete: answeredItems.length === items.length,
  };
};

const toggleScore = (code: string, score: number) => (current: ScoreMap): ScoreMap => ({
  ...current,
  [code]: current[code] === score ? undefined : score,
});

// 키보드 빠른 입력: 점수 묶음([data-score-group])끼리 포커스를 옮깁니다.
// 같은 목록([data-score-list]) 안에서만 이동합니다.
const focusScoreGroup = (from: HTMLElement, offset: number) => {
  const group = from.closest<HTMLElement>("[data-score-group]");
  const list = group?.closest<HTMLElement>("[data-score-list]");
  if (!group || !list) return false;
  const groups = Array.from(list.querySelectorAll<HTMLElement>("[data-score-group]"));
  const target = groups[groups.indexOf(group) + offset];
  if (!target) return false;
  const button =
    target.querySelector<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]') ??
    target.querySelector<HTMLElement>("button");
  button?.focus();
  button?.scrollIntoView({ block: "nearest" });
  return true;
};

const isPlainKey = (event: KeyboardEvent) =>
  !event.altKey && !event.ctrlKey && !event.metaKey;

// 숫자키로 점수를 입력하고 다음 문항으로, ↑/↓로 문항 이동, Delete·Backspace로 지웁니다.
// 같은 숫자를 다시 눌러도 점수를 지우지 않고 다음 문항으로 넘어갑니다.
const handleScoreListKey = (
  event: KeyboardEvent<HTMLElement>,
  allowed: readonly number[],
  current: number | undefined,
  toggle: (score: number) => void,
) => {
  if (!isPlainKey(event)) return;
  const target = event.target as HTMLElement;
  if (/^[0-9]$/.test(event.key)) {
    const score = Number(event.key);
    if (!allowed.includes(score)) return;
    event.preventDefault();
    if (current !== score) toggle(score);
    focusScoreGroup(target, 1);
  } else if (event.key === "Delete" || event.key === "Backspace") {
    if (current === undefined) return;
    event.preventDefault();
    toggle(current);
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    if (focusScoreGroup(target, event.key === "ArrowDown" ? 1 : -1)) event.preventDefault();
  }
};

const PHQ_SCORES = [0, 1, 2, 3] as const;
const SEVEN_POINT_SCORES = [1, 2, 3, 4, 5, 6, 7] as const;

const scaleSummary = (progress: ScaleProgress, interpretation?: string) =>
  !progress.started
    ? "미시행 · 펼쳐서 평가를 시작합니다"
    : progress.complete
      ? `총점 ${progress.total}점${interpretation ? ` · ${interpretation}` : ""}`
      : `${progress.answered}/${progress.count}문항 응답 · 부분합 ${progress.total}점`;
type Draft = {
  form: FormState;
  mseSelections: MseFindings;
  scores: ScoreMap;
  bprsScores: ScoreMap;
  phqScores: ScoreMap;
  ymrsScores: ScoreMap;
  hamdScores: ScoreMap;
  madrsScores: ScoreMap;
};

// 같은 브라우저 탭 안에서만 유지되고 탭을 닫으면 브라우저가 지웁니다.
const DRAFT_STORAGE_KEY = "jnuh-psy-er-draft-v1";
const UNDO_TIMEOUT_MS = 10000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const draftHasContent = (draft: Draft) =>
  Object.values(draft.form).some((value) => value.trim() !== "")
  || Object.values(draft.mseSelections).some((findings) => Object.keys(findings).length > 0)
  || [draft.scores, draft.bprsScores, draft.phqScores, draft.ymrsScores, draft.hamdScores, draft.madrsScores]
    .some((scoreMap) => Object.values(scoreMap).some((score) => score !== undefined));

const readScores = (value: unknown, items: Array<{ code: string }>): ScoreMap => {
  const restored = emptyScores(items);
  if (!isRecord(value)) return restored;
  for (const item of items) {
    const score = value[item.code];
    if (typeof score === "number" && Number.isFinite(score)) restored[item.code] = score;
  }
  return restored;
};

const readDraft = (): Draft | null => {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    const form: FormState = {};
    if (isRecord(parsed.form)) {
      for (const [key, value] of Object.entries(parsed.form)) {
        if (typeof value === "string") form[key] = value;
      }
    }
    const mseSelections: MseFindings = {};
    if (isRecord(parsed.mseSelections)) {
      for (const [key, value] of Object.entries(parsed.mseSelections)) {
        const findings: Record<string, MseFinding> = {};
        if (Array.isArray(value)) {
          // 이전 버전은 체크한 항목만 배열로 저장했으므로 모두 있음(+)으로 옮깁니다.
          for (const label of value) if (typeof label === "string") findings[label] = "present";
        } else if (isRecord(value)) {
          for (const [label, finding] of Object.entries(value)) {
            if (finding === "present" || finding === "absent") findings[label] = finding;
          }
        }
        if (Object.keys(findings).length) mseSelections[key] = findings;
      }
    }
    return {
      form,
      mseSelections,
      scores: readScores(parsed.scores, PANSS_ITEMS),
      bprsScores: readScores(parsed.bprsScores, BPRS_ITEMS),
      phqScores: readScores(parsed.phqScores, PHQ_ITEMS),
      ymrsScores: readScores(parsed.ymrsScores, YMRS_ITEMS),
      hamdScores: readScores(parsed.hamdScores, HAMD_ITEMS),
      madrsScores: readScores(parsed.madrsScores, MADRS_ITEMS),
    };
  } catch {
    return null;
  }
};

type SectionStatus = {
  state: "empty" | "partial" | "done";
  badge?: string;
  description?: string;
  tone?: "alert";
};

const countStatus = (filled: number, total: number): SectionStatus =>
  filled === 0
    ? { state: "empty" }
    : filled >= total
      ? { state: "done", badge: "✓", description: "완료" }
      : { state: "partial", badge: `${filled}/${total}`, description: `${total}개 중 ${filled}개 작성` };

const RISK_FIELD_KEYS = ["suicideRisk", "violenceRisk", "meansAccess", "protectiveFactors", "safetyPlan"];
const SUMMARY_FIELD_KEYS = ["impression", "medicalWorkup", "plan", "clinician"];

type PanssItem = {
  code: string;
  name: string;
  englishName: string;
  group: "P" | "N" | "G";
  definition: string;
  example: string;
};
type BprsItem = {
  code: string;
  name: string;
  englishName: string;
  source: "언어적 보고" | "행동 관찰";
  definition: string;
  example: string;
};
type MseOption = { label: string; definition: string; example: string };
// MSE 소견: 있음(+) / 없음(-). 항목이 없으면 미평가입니다.
type MseFinding = "present" | "absent";
type MseFindings = Record<string, Record<string, MseFinding>>;
type MseSection = {
  key: string;
  title: string;
  tabTitle?: string;
  subtitle?: string;
  definition: string;
  options: MseOption[];
};
type CssrsIdeationItem = {
  key: string;
  level: number;
  title: string;
  definition: string;
  question: string;
};
type CssrsIntensityItem = {
  key: string;
  title: string;
  question: string;
  options: Array<{ value: string; label: string }>;
};
type CssrsBehaviorItem = {
  key: string;
  countKey?: string;
  title: string;
  definition: string;
};
type PhqItem = {
  code: string;
  question: string;
};
type AnchoredItem = {
  code: string;
  name: string;
  englishName: string;
  anchors: Array<{ score: number; label: string }>;
  questions: string[];
  criterion: string;
};

const PHQ_ITEMS: PhqItem[] = [
  { code: "PHQ1", question: "기분이 가라앉거나, 우울하거나 희망이 없다고 느꼈다." },
  { code: "PHQ2", question: "평소 하던 일에 대한 흥미가 없어지거나 즐거움을 느끼지 못했다." },
  { code: "PHQ3", question: "잠들기가 어렵거나 자주 깼다. 혹은 너무 많이 잤다." },
  { code: "PHQ4", question: "평소보다 식욕이 줄었다. 혹은 평소보다 많이 먹었다." },
  { code: "PHQ5", question: "다른 사람들이 눈치 챌 정도로 평소보다 말과 행동이 느려졌다. 혹은 너무 안절부절못해서 가만히 앉아 있을 수 없었다." },
  { code: "PHQ6", question: "피곤하고 기운이 없었다." },
  { code: "PHQ7", question: "내가 잘못했거나 실패했다는 생각이 들었다. 혹은 자신과 가족을 실망시켰다고 생각했다." },
  { code: "PHQ8", question: "학교 공부, 독서, TV 시청 같은 일상적인 일에도 집중할 수가 없었다." },
  { code: "PHQ9", question: "차라리 죽는 것이 더 낫겠다고 생각했다. 혹은 자해할 생각을 했다." },
];

const PHQ_OPTIONS = [
  { score: 0, label: "없었음" },
  { score: 1, label: "2일 이상" },
  { score: 2, label: "1주일 이상" },
  { score: 3, label: "거의 매일" },
];

const YMRS_ITEMS: AnchoredItem[] = [
  {
    code: "Y1",
    name: "고조된 기분",
    englishName: "Elevated Mood",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "물어보았을 때 경도로 고조되었거나 고조되어 있을 가능성이 있다." },
      { score: 2, label: "주관적으로 명백하게 고조되어 있다. 낙관적이거나 자신감에 차 있고 유쾌하며 내용에 적절하다." },
      { score: 3, label: "고조되어 있거나 내용에 부적절하다. 익살맞다." },
      { score: 4, label: "다행감. 부적절하게 웃거나 노래를 부른다." },
    ],
    questions: [
      "지난 한 주 동안 기분이 어땠습니까?",
      "미래에 대해 낙관적이었습니까? 그렇게 느낄 만한 이유가 있었습니까?",
      "특별히 자신감이 넘쳤습니까?",
      "기분이 좋거나 약간 들뜬 것처럼 느낀 적이 있었습니까?",
      "평소에는 우습지 않던 일로 웃거나, 다른 사람은 경박하다고 생각하는 일에 웃거나 농담한 적이 있었습니까?",
    ],
    criterion: "기분에만 평가를 국한합니다. 환자는 에너지 증가나 짜증을 고조된 기분으로 잘못 이해할 수 있습니다.",
  },
  {
    code: "Y2",
    name: "운동 활동-에너지 증가",
    englishName: "Increased Motor Activity",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "주관적으로 증가되어 있다." },
      { score: 2, label: "활기차고 면담 중 몸짓이 증가되어 있다." },
      { score: 3, label: "과다한 에너지와 활동성, 안절부절못함이 있으나 진정될 수 있다." },
      { score: 4, label: "운동성 흥분과 지속적인 과다활동이 있으며 진정될 수 없다." },
    ],
    questions: [
      "지난 한 주 동안 에너지 수준은 어떠했습니까?",
      "특별히 에너지가 넘친다고 느낀 적이 있었습니까? 진정하기 힘들었습니까?",
      "신체적으로 안절부절못했습니까? 가만히 앉아 있지 못했습니까?",
      "평소보다 더 활동적이었거나 일을 더 많이 했습니까?",
    ],
    criterion: "기준점들을 구분하는 동작이나 특징이 중요합니다.",
  },
  {
    code: "Y3",
    name: "성적 관심",
    englishName: "Sexual Interest",
    anchors: [
      { score: 0, label: "정상이며 증가되어 있지 않다." },
      { score: 1, label: "경도로 증가되었거나 증가되어 있을 가능성이 있다." },
      { score: 2, label: "물어볼 때 명백하게 주관적으로 증가되어 있다." },
      { score: 3, label: "자발적으로 성적인 내용을 자세히 말하거나 성욕 항진을 보고한다." },
      { score: 4, label: "환자·치료진·평가자에게 공공연하게 성적인 행동을 한다." },
    ],
    questions: [
      "평소보다 성적 관심이 많았습니까?",
      "평소와는 다른 성적 행동을 하였습니까?",
      "평소보다 성적인 이야기나 농담을 더 많이 하였습니까?",
    ],
    criterion: "실제 행동보다 환자가 성에 관해 무엇을 생각하고 얼마나 관심을 보이는지가 중요합니다.",
  },
  {
    code: "Y4",
    name: "수면",
    englishName: "Sleep",
    anchors: [
      { score: 0, label: "수면시간의 감소가 없다고 보고한다." },
      { score: 1, label: "정상 수면시간보다 1시간 미만 감소되어 있다." },
      { score: 2, label: "정상 수면시간보다 1시간 이상 감소되어 있다." },
      { score: 3, label: "수면에 대한 필요성이 감소했다고 보고한다." },
      { score: 4, label: "수면의 필요성을 부인한다." },
    ],
    questions: [
      "잠을 몇 시간 잡니까?",
      "평소보다 덜 자고 싶었습니까?",
      "덜 잤는데도 여전히 편안했습니까?",
    ],
    criterion: "수면 욕구 감소와 단순한 수면장애를 구분합니다. 잠들기 어렵다는 것만으로는 충분하지 않습니다.",
  },
  {
    code: "Y5",
    name: "자극과민성",
    englishName: "Irritability",
    anchors: [
      { score: 0, label: "없다." },
      { score: 2, label: "주관적으로 증가되어 있다." },
      { score: 4, label: "면담 중 때때로 과민하거나 최근 화·짜증의 에피소드가 있었다." },
      { score: 6, label: "면담 중 자주 과민하며 내내 무뚝뚝하고 퉁명스럽다." },
      { score: 8, label: "적대적이거나 비협조적이며 면담이 불가능하다." },
    ],
    questions: [
      "일어난 일이나 사람들이 당신을 대하는 태도 때문에 짜증이 났습니까?",
      "이런 일 때문에 평소보다 더 괴로웠습니까?",
      "종종 과민했습니까?",
      "화난 것을 어떻게 표현했습니까?",
    ],
    criterion: "환자가 말하는 ‘과민함’의 의미를 명확히 하고, 같은 상황에서 정상적으로 예상되는 반응인지 함께 판단합니다.",
  },
  {
    code: "Y6",
    name: "말(속도와 양)",
    englishName: "Speech-rate and Amount",
    anchors: [
      { score: 0, label: "증가하지 않았다." },
      { score: 2, label: "말이 많은 듯한 느낌이 든다." },
      { score: 4, label: "때때로 속도와 양이 증가하거나 장황하다." },
      { score: 6, label: "밀어내듯 말하며 속도와 양이 지속적으로 증가하고 중단시키기 힘들다." },
      { score: 8, label: "쏟아내듯 말해 중단시킬 수 없거나 계속 말을 한다." },
    ],
    questions: [
      "평소보다 말이 더 많았습니까?",
      "누군가에게 말할 틈을 주지 않는다는 지적을 받았습니까?",
      "한 번 말을 시작하면 멈추기 어려웠습니까?",
      "말을 너무 빨리 해서 사람들이 이해하지 못한 적이 있었습니까?",
    ],
    criterion: "환자 보고와 면담 관찰이 다르면 더 높은 점수를 원칙으로 하며, 지난 한 주의 면담 외 상황도 반영합니다.",
  },
  {
    code: "Y7",
    name: "언어-사고 장애",
    englishName: "Language-thought Disorder",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "우원적이고 경도로 산만하며 사고가 빠르다." },
      { score: 2, label: "산만하고 사고 목표를 잃으며 주제가 자주 바뀌고 사고가 질주한다." },
      { score: 3, label: "사고의 비약·이탈로 따라잡기 힘들며 운율적 언어 또는 반향 언어가 있다." },
      { score: 4, label: "지리멸렬하여 의사소통이 불가능하다." },
    ],
    questions: [
      "평소보다 아이디어가 더 많거나 기발한 생각이 떠오르곤 했습니까?",
      "지난 한 주 동안 유달리 생각이 예리하거나 명쾌하였습니까?",
      "종종 산만해졌거나 머리가 매우 빨리 돌아가는 것 같았습니까?",
      "생각이 너무 많아 말의 흐름을 놓치거나 세부적인 데 치우쳐 헤맨 적이 있었습니까?",
    ],
    criterion: "지난 한 주 동안 생각이 얼마나 명료했는지를 묻는 경계심이 적은 질문으로 시작합니다.",
  },
  {
    code: "Y8",
    name: "내용",
    englishName: "Content",
    anchors: [
      { score: 0, label: "정상." },
      { score: 2, label: "실현 가능성이 의심스러운 계획이나 새로운 관심이 있다." },
      { score: 4, label: "특별하고 구체적인 계획 또는 지나친 종교성이 있다." },
      { score: 6, label: "과대사고, 편집성 사고 또는 관계사고가 있다." },
      { score: 8, label: "망상 또는 환각이 있다." },
    ],
    questions: [
      "새로운 계획을 세우거나 시작했습니까? 특별한 일을 해냈거나 평소보다 더 유능했습니까?",
      "평소보다 사물을 더 깊이 이해하거나 종교적인 통찰력을 얻었다고 느꼈습니까?",
      "우연의 일치나 주변 일에서 특별한 의미를 더 많이 발견했습니까?",
      "다른 사람들이 당신에 대해 말하거나 해치려 한다고 느꼈습니까?",
      "다른 사람들이 보거나 듣지 못하는 것을 보거나 들은 적이 있었습니까?",
    ],
    criterion: "계획이 환자에게 갖는 가치와 중요성, 현실 타당성을 검토합니다. 한 번이라도 분명한 망상·환각이 있었다면 8점입니다.",
  },
  {
    code: "Y9",
    name: "파탄적-공격적 행동",
    englishName: "Disruptive-Aggressive Behavior",
    anchors: [
      { score: 0, label: "없고 협조적이다." },
      { score: 2, label: "빈정대거나 때때로 언성을 높이고 방어적이다." },
      { score: 4, label: "요구가 많고 병동에서 위협적인 행동을 한다." },
      { score: 6, label: "면담자를 위협하거나 고함을 질러 면담이 어렵다." },
      { score: 8, label: "폭력적·파괴적이며 면담이 불가능하다." },
    ],
    questions: [
      "다른 사람들과 어떻게 지냈으며 협조적이었습니까?",
      "언성을 높이거나 요구가 많거나 빈정거린 적이 있었습니까?",
      "다른 사람들과 맞부딪힌 적이 있었습니까? 어떤 일이 있었습니까?",
      "고함, 물건 던지기, 위협 또는 파괴적인 행동을 한 적이 있었습니까?",
    ],
    criterion: "면담 태도와 방문 전 대인관계를 함께 봅니다. 한 번이라도 폭력을 행사했다면 8점, 면담자를 위협했다면 6점입니다.",
  },
  {
    code: "Y10",
    name: "용모",
    englishName: "Appearance",
    anchors: [
      { score: 0, label: "복장과 차림새가 적절하다." },
      { score: 1, label: "약간 흐트러진 듯하다." },
      { score: 2, label: "단정하지 못하고 중등도로 헝클어졌거나 지나치게 옷치장을 한다." },
      { score: 3, label: "옷차림이 헝클어졌거나 부분적으로만 입고, 지나치게 화려하게 화장한다." },
      { score: 4, label: "완전히 흐트러졌거나 장식이 요란하고 옷차림이 괴상하다." },
    ],
    questions: [
      "용모와 옷차림새를 단정히 했습니까? 그렇게 하기 힘들었습니까?",
      "남이 보기에 지나치게 옷을 차려입었거나 제대로 갖춰 입지 못한 적이 있었습니까?",
      "지난 한 주 동안 평소와 다른 색깔의 옷을 선택했습니까?",
      "평소보다 보석 장식이나 화장을 더 많이 했거나 차림새에 전혀 신경 쓰지 않은 적이 있었습니까?",
    ],
    criterion: "최소한의 수정이 필요한 ‘약간 흐트러짐’과 단정하지 못한 상태를 구분합니다. 지나친 보석·화장은 3점 기준입니다.",
  },
  {
    code: "Y11",
    name: "병식",
    englishName: "Insight",
    anchors: [
      { score: 0, label: "병을 인정하고 치료 필요성에 동의한다." },
      { score: 1, label: "병일 수도 있다고 인정한다." },
      { score: 2, label: "행동 변화를 인정하지만 병은 부인한다." },
      { score: 3, label: "행동 변화 가능성은 인정하지만 병은 부인한다." },
      { score: 4, label: "행동 변화를 전적으로 부인한다." },
    ],
    questions: [
      "지난 한 주를 돌이켜볼 때 자신에게 이례적인 행동이라고 기억될 만한 일을 했습니까?",
      "그 행동은 기분이 들떠서 그랬다고 생각합니까?",
      "관찰되거나 보고된 행동에 대해 본인은 어떻게 생각합니까?",
    ],
    criterion: "기분장애에 따른 행동 변화를 인정하면 많아야 1점입니다. 문제를 다른 요인 탓으로 돌리면 2점, 완전히 부인하면 4점입니다.",
  },
];

// HAM-D 17문항(Hamilton, 1960). 앵커는 원척도를 바탕으로 한 요약 번역이며, 질문은 면담 보조용 예시입니다.
const HAMD_ITEMS: AnchoredItem[] = [
  {
    code: "H1",
    name: "우울한 기분",
    englishName: "Depressed Mood",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "질문했을 때만 슬픔·절망·무력감·무가치감을 말한다." },
      { score: 2, label: "자발적으로 이러한 감정을 말한다." },
      { score: 3, label: "말하지 않아도 표정·자세·목소리·눈물 경향으로 드러난다." },
      { score: 4, label: "언어적·비언어적 표현이 사실상 이러한 감정뿐이다." },
    ],
    questions: [
      "지난 한 주 동안 기분이 어떠셨습니까?",
      "우울하거나 울적하다고 느낀 적이 있었습니까? 얼마나 자주, 얼마나 오래 그랬습니까?",
      "울고 싶거나 실제로 운 적이 있었습니까?",
    ],
    criterion: "환자의 보고와 면담 중 관찰된 정서 표현을 함께 반영합니다.",
  },
  {
    code: "H2",
    name: "죄책감",
    englishName: "Feelings of Guilt",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "자책하거나 다른 사람을 실망시켰다고 느낀다." },
      { score: 2, label: "과거의 잘못이나 죄스러운 행동을 곱씹으며 죄책감을 느낀다." },
      { score: 3, label: "현재의 병이 벌이라고 생각한다. 죄책망상." },
      { score: 4, label: "비난·고발하는 목소리를 듣거나 위협적인 환시를 경험한다." },
    ],
    questions: [
      "자신을 탓하거나 다른 사람을 실망시켰다고 느낀 적이 있었습니까?",
      "과거에 잘못한 일 때문에 괴로웠습니까?",
      "지금 아픈 것이 벌을 받는 것이라고 느낀 적이 있습니까?",
    ],
    criterion: "3점 이상은 망상적 확신이나 환각이 동반될 때 평가합니다.",
  },
  {
    code: "H3",
    name: "자살",
    englishName: "Suicide",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "삶이 살 가치가 없다고 느낀다." },
      { score: 2, label: "죽었으면 좋겠다고 바라거나 자신이 죽을 가능성을 생각한다." },
      { score: 3, label: "자살사고 또는 자살 제스처가 있다." },
      { score: 4, label: "자살을 시도했다. 심각한 시도는 모두 4점." },
    ],
    questions: [
      "사는 것이 의미 없다고 느낀 적이 있었습니까?",
      "죽었으면 좋겠다는 생각을 한 적이 있었습니까?",
      "스스로 목숨을 끊는 것을 생각하거나 실제로 시도한 적이 있었습니까?",
    ],
    criterion: "1점 이상이면 응급 위험도 평가의 C-SSRS와 안전계획을 반드시 함께 확인합니다.",
  },
  {
    code: "H4",
    name: "초기 불면",
    englishName: "Insomnia: Early",
    anchors: [
      { score: 0, label: "잠들기 어렵지 않다." },
      { score: 1, label: "가끔 잠들기 어렵다(30분 이상)." },
      { score: 2, label: "매일 밤 잠들기 어렵다." },
    ],
    questions: [
      "잠자리에 누운 뒤 잠들기까지 얼마나 걸립니까?",
      "지난 한 주 중 잠들기 어려웠던 밤이 며칠이었습니까?",
    ],
    criterion: "잠들기까지 30분 이상 걸리는 경우를 기준으로 빈도에 따라 평가합니다.",
  },
  {
    code: "H5",
    name: "중기 불면",
    englishName: "Insomnia: Middle",
    anchors: [
      { score: 0, label: "어려움이 없다." },
      { score: 1, label: "밤중에 잠을 설치거나 깊이 자지 못한다고 호소한다." },
      { score: 2, label: "밤중에 깬다. 화장실 외의 이유로 잠자리에서 일어나면 모두 2점." },
    ],
    questions: [
      "잠든 뒤 밤중에 깬 적이 있었습니까?",
      "깨면 잠자리에서 일어났습니까? 화장실 때문이었습니까?",
    ],
    criterion: "화장실에 다녀온 뒤 바로 다시 잠든 경우는 포함하지 않습니다.",
  },
  {
    code: "H6",
    name: "말기 불면",
    englishName: "Insomnia: Late",
    anchors: [
      { score: 0, label: "어려움이 없다." },
      { score: 1, label: "새벽에 일찍 깨지만 다시 잠든다." },
      { score: 2, label: "일어나면 다시 잠들지 못한다." },
    ],
    questions: [
      "아침에 평소보다 일찍 깼습니까?",
      "일찍 깬 뒤 다시 잠들 수 있었습니까?",
    ],
    criterion: "평소 기상 시각과 비교해 평가합니다.",
  },
  {
    code: "H7",
    name: "일과 활동",
    englishName: "Work and Activities",
    anchors: [
      { score: 0, label: "어려움이 없다." },
      { score: 1, label: "일·활동·취미와 관련해 무능력감, 피로, 쇠약감을 느낀다." },
      { score: 2, label: "흥미를 잃었다. 직접 보고하거나 무관심·우유부단·망설임으로 드러난다." },
      { score: 3, label: "실제 활동 시간이나 생산성이 줄었다. 입원 환자는 하루 3시간 미만 활동." },
      { score: 4, label: "현재 병 때문에 일을 그만두었다. 입원 환자는 도움 없이 병동 일을 하지 못한다." },
    ],
    questions: [
      "일이나 집안일, 취미 활동은 어떻게 지내셨습니까?",
      "예전만큼 흥미나 의욕이 있었습니까?",
      "하는 일의 양이나 시간이 줄었습니까?",
    ],
    criterion: "흥미 상실과 실제 기능 저하를 구분하여, 행동 변화가 있으면 3점 이상으로 평가합니다.",
  },
  {
    code: "H8",
    name: "지체",
    englishName: "Retardation",
    anchors: [
      { score: 0, label: "말과 사고가 정상이다." },
      { score: 1, label: "면담 중 약간의 지체가 있다." },
      { score: 2, label: "면담 중 명백한 지체가 있다." },
      { score: 3, label: "지체로 면담이 어렵다." },
      { score: 4, label: "완전한 혼미 상태다." },
    ],
    questions: [],
    criterion: "면담 중 관찰한 사고·말의 속도, 집중력 저하, 운동 활동 감소를 평가합니다.",
  },
  {
    code: "H9",
    name: "초조",
    englishName: "Agitation",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "가만히 있지 못하고 꼼지락거린다." },
      { score: 2, label: "손이나 머리카락 등을 만지작거린다." },
      { score: 3, label: "돌아다니거나 가만히 앉아 있지 못한다." },
      { score: 4, label: "손을 비틀고, 손톱을 물어뜯고, 머리카락을 뽑고, 입술을 깨문다." },
    ],
    questions: [],
    criterion: "면담 중 관찰한 운동성 초조를 평가합니다.",
  },
  {
    code: "H10",
    name: "정신적 불안",
    englishName: "Anxiety: Psychic",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "주관적인 긴장과 과민함이 있다." },
      { score: 2, label: "사소한 일을 걱정한다." },
      { score: 3, label: "표정이나 말에서 걱정스러운 태도가 드러난다." },
      { score: 4, label: "묻지 않아도 두려움을 표현한다." },
    ],
    questions: [
      "긴장되거나 신경이 곤두선 적이 있었습니까?",
      "평소에는 신경 쓰지 않던 사소한 일까지 걱정했습니까?",
    ],
    criterion: "환자가 보고한 걱정·긴장과 면담 중 관찰된 불안을 함께 봅니다.",
  },
  {
    code: "H11",
    name: "신체적 불안",
    englishName: "Anxiety: Somatic",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "경도." },
      { score: 2, label: "중등도." },
      { score: 3, label: "고도." },
      { score: 4, label: "기능을 할 수 없을 정도다." },
    ],
    questions: [
      "불안할 때 입 마름, 소화불량, 설사, 복통, 트림이 있었습니까?",
      "가슴 두근거림, 두통, 과호흡, 한숨, 잦은 소변, 땀이 있었습니까?",
    ],
    criterion: "불안에 동반되는 위장관·심혈관·호흡기·비뇨기 증상과 발한의 정도를 평가합니다. 복용 약물 부작용과 구분합니다.",
  },
  {
    code: "H12",
    name: "위장관 신체증상",
    englishName: "Somatic Symptoms: Gastrointestinal",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "식욕이 줄었지만 권하지 않아도 먹는다. 복부가 무겁다." },
      { score: 2, label: "권하지 않으면 먹기 어렵다. 위장 증상으로 약을 요청하거나 필요로 한다." },
    ],
    questions: [
      "식욕은 어떻습니까?",
      "다른 사람이 권해야 겨우 먹습니까?",
    ],
    criterion: "우울과 관련된 식욕 저하를 중심으로 평가합니다.",
  },
  {
    code: "H13",
    name: "일반 신체증상",
    englishName: "Somatic Symptoms: General",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "팔다리·등·머리가 무겁거나 아프고, 근육통, 기력 상실, 피로감이 있다." },
      { score: 2, label: "분명한 증상이 있으면 모두 2점." },
    ],
    questions: [
      "기운이 없거나 쉽게 피곤했습니까?",
      "몸이 무겁거나 여기저기 아픈 곳이 있었습니까?",
    ],
    criterion: "피로, 기력 저하, 무거움, 통증을 평가합니다.",
  },
  {
    code: "H14",
    name: "성적 증상",
    englishName: "Genital Symptoms",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "경도." },
      { score: 2, label: "고도." },
    ],
    questions: [
      "성적 관심이나 욕구에 변화가 있었습니까?",
      "월경에 변화가 있었습니까? (해당 시)",
    ],
    criterion: "성욕 감소, 월경 장애 등을 평가합니다. 정보가 부족하면 평가 불가로 기록하는 것을 고려합니다.",
  },
  {
    code: "H15",
    name: "건강염려증",
    englishName: "Hypochondriasis",
    anchors: [
      { score: 0, label: "없다." },
      { score: 1, label: "자기 몸에 몰두한다." },
      { score: 2, label: "건강에 집착한다." },
      { score: 3, label: "자주 호소하고 도움을 요청한다." },
      { score: 4, label: "건강염려 망상이 있다." },
    ],
    questions: [
      "몸이나 건강 상태에 대해 많이 걱정했습니까?",
      "심각한 병이 있다고 생각합니까?",
    ],
    criterion: "실제 신체질환에 대한 적절한 걱정과 구분합니다.",
  },
  {
    code: "H16",
    name: "체중 감소",
    englishName: "Loss of Weight",
    anchors: [
      { score: 0, label: "체중 감소가 없다." },
      { score: 1, label: "현재 병과 관련된 체중 감소 가능성이 있다." },
      { score: 2, label: "환자 보고상 분명한 체중 감소가 있다." },
    ],
    questions: [
      "우울해진 뒤 체중이 줄었습니까? 얼마나 줄었습니까?",
      "옷이 헐렁해졌다는 느낌이 있습니까?",
    ],
    criterion: "병력으로 평가합니다. 매주 체중을 잰 경우: 주당 0.5kg 미만 감소 0점, 0.5kg 이상 1점, 1kg 이상 2점.",
  },
  {
    code: "H17",
    name: "병식",
    englishName: "Insight",
    anchors: [
      { score: 0, label: "우울하고 병이 있음을 인정한다." },
      { score: 1, label: "병을 인정하지만 음식·날씨·과로·바이러스·휴식 부족 등의 탓으로 돌린다." },
      { score: 2, label: "병이 있음을 전적으로 부인한다." },
    ],
    questions: [
      "지금 겪고 있는 문제가 무엇 때문이라고 생각합니까?",
      "치료가 필요하다고 생각합니까?",
    ],
    criterion: "우울 증상을 병으로 인식하는 정도를 평가합니다.",
  },
];

// MADRS 10문항(Montgomery & Åsberg, 1979). 0·2·4·6점은 원척도 앵커의 요약 번역이고,
// 1·3·5점은 앵커 사이의 중간 점수입니다. 질문은 면담 보조용 예시입니다.
const madrsAnchors = (zero: string, two: string, four: string, six: string) => [
  { score: 0, label: zero },
  { score: 1, label: "0점과 2점 사이." },
  { score: 2, label: two },
  { score: 3, label: "2점과 4점 사이." },
  { score: 4, label: four },
  { score: 5, label: "4점과 6점 사이." },
  { score: 6, label: six },
];

const MADRS_ITEMS: AnchoredItem[] = [
  {
    code: "M1",
    name: "겉으로 드러나는 슬픔",
    englishName: "Apparent Sadness",
    anchors: madrsAnchors(
      "슬픔이 없다.",
      "기운 없어 보이지만 어렵지 않게 밝아진다.",
      "대부분의 시간 슬프고 불행해 보인다.",
      "항상 비참해 보인다. 극도로 낙담해 있다.",
    ),
    questions: [],
    criterion: "말·표정·자세에 드러나는 낙담, 침울, 절망을 관찰로 평가합니다. 일시적인 기분 전환이 가능한지를 함께 봅니다.",
  },
  {
    code: "M2",
    name: "보고된 슬픔",
    englishName: "Reported Sadness",
    anchors: madrsAnchors(
      "상황에 맞는 일시적인 슬픔.",
      "슬프거나 울적하지만 어렵지 않게 밝아진다.",
      "슬픔이나 침울함이 지속되나 외부 상황에 따라 기분이 아직 달라진다.",
      "변함없이 계속되는 슬픔, 비참함, 낙담.",
    ),
    questions: [
      "지난 한 주 동안 기분이 어떠셨습니까? 슬프거나 울적했습니까?",
      "그런 기분이 얼마나 자주, 얼마나 오래 계속됐습니까?",
      "좋은 일이 있으면 기분이 나아집니까?",
    ],
    criterion: "겉모습과 관계없이 환자가 보고한 우울한 기분을 평가합니다. 강도, 지속 기간, 상황에 따라 기분이 바뀌는 정도를 반영합니다.",
  },
  {
    code: "M3",
    name: "내적 긴장",
    englishName: "Inner Tension",
    anchors: madrsAnchors(
      "평온하다. 잠깐 스치는 긴장만 있다.",
      "가끔 초조하고 막연히 불편하다.",
      "지속적인 내적 긴장이나 간헐적 공황이 있어 애써야 조절된다.",
      "끊임없는 두려움이나 고뇌. 압도적인 공황.",
    ),
    questions: [
      "지난 한 주 동안 긴장되거나 초조하거나 불안했습니까?",
      "그런 느낌을 스스로 가라앉힐 수 있었습니까?",
      "갑자기 극심하게 두려워진 적이 있었습니까?",
    ],
    criterion: "막연한 불편감, 초조, 내적 긴장, 공황이나 두려움에 이르는 느낌을 강도·빈도·지속시간과 안심시켜야 하는 정도로 평가합니다.",
  },
  {
    code: "M4",
    name: "수면 감소",
    englishName: "Reduced Sleep",
    anchors: madrsAnchors(
      "평소처럼 잔다.",
      "잠들기가 약간 어렵거나 잠이 약간 줄고 얕거나 자주 깬다.",
      "수면이 적어도 2시간 줄었거나 끊긴다.",
      "하루 2–3시간 미만으로 잔다.",
    ),
    questions: [
      "지난 한 주 동안 평소와 비교해 잠은 어떠셨습니까?",
      "잠드는 데 얼마나 걸리고, 밤에 몇 번 깹니까?",
      "평소보다 몇 시간 덜 잡니까?",
    ],
    criterion: "환자의 평소 수면과 비교해 수면 시간이나 깊이가 줄어든 정도를 평가합니다.",
  },
  {
    code: "M5",
    name: "식욕 감소",
    englishName: "Reduced Appetite",
    anchors: madrsAnchors(
      "식욕이 정상이거나 늘었다.",
      "식욕이 약간 줄었다.",
      "식욕이 없다. 음식 맛을 모르겠다.",
      "먹으라고 설득해야 겨우 먹는다.",
    ),
    questions: [
      "지난 한 주 동안 식욕은 어떠셨습니까?",
      "음식 맛이 평소와 같습니까? 억지로 먹어야 합니까?",
    ],
    criterion: "평소와 비교한 식욕 상실을 평가합니다.",
  },
  {
    code: "M6",
    name: "집중 곤란",
    englishName: "Concentration Difficulties",
    anchors: madrsAnchors(
      "집중에 어려움이 없다.",
      "가끔 생각을 정리하기 어렵다.",
      "집중하고 생각을 이어가기 어려워 책을 읽거나 대화를 나누는 능력이 줄었다.",
      "큰 어려움 없이는 책을 읽거나 대화할 수 없다.",
    ),
    questions: [
      "지난 한 주 동안 집중하기 어려웠습니까?",
      "신문이나 책을 읽거나 TV를 보면서 내용을 따라갈 수 있었습니까?",
      "대화를 나누다 흐름을 놓친 적이 있었습니까?",
    ],
    criterion: "생각을 모으기 어려운 정도부터 집중력이 크게 떨어진 상태까지를 강도·빈도·무력해지는 정도로 평가합니다.",
  },
  {
    code: "M7",
    name: "무기력",
    englishName: "Lassitude",
    anchors: madrsAnchors(
      "시작하는 데 거의 어려움이 없다. 굼뜨지 않다.",
      "활동을 시작하기 어렵다.",
      "단순한 일상 활동도 시작하기 어렵고 애써야 해낸다.",
      "완전한 무기력. 도움 없이는 아무것도 하지 못한다.",
    ),
    questions: [
      "지난 한 주 동안 일을 시작하기가 어려웠습니까?",
      "씻기, 옷 입기 같은 일상적인 일도 억지로 해야 했습니까?",
    ],
    criterion: "일상 활동을 시작하기 어렵거나 느려진 정도를 평가합니다.",
  },
  {
    code: "M8",
    name: "느끼지 못함",
    englishName: "Inability to Feel",
    anchors: madrsAnchors(
      "주변과 다른 사람에 대한 관심이 정상이다.",
      "평소 관심사를 즐기는 능력이 줄었다.",
      "주변에 대한 관심을 잃었다. 친구와 지인에 대한 감정이 사라졌다.",
      "감정이 마비된 듯해 분노·슬픔·즐거움을 느끼지 못하고, 가까운 가족과 친구에게도 아무 감정이 없거나 그 때문에 괴롭다.",
    ),
    questions: [
      "평소 즐기던 일에 대한 흥미가 줄었습니까?",
      "가족이나 친구에게 느끼는 감정이 평소와 다릅니까?",
      "기쁘거나 슬픈 감정을 예전처럼 느낍니까?",
    ],
    criterion: "주변이나 평소 즐겁던 활동에 대한 관심이 줄었다는 주관적 경험을 평가합니다. 사람이나 활동에 대해 정서적으로 반응하는 능력이 줄어든 정도를 봅니다.",
  },
  {
    code: "M9",
    name: "비관적 사고",
    englishName: "Pessimistic Thoughts",
    anchors: madrsAnchors(
      "비관적인 생각이 없다.",
      "실패감, 자책, 자기비하가 오락가락한다.",
      "지속적인 자책, 또는 분명하지만 아직 합리적인 죄책감. 미래를 점점 비관한다.",
      "파멸·회한·용서받을 수 없는 죄에 대한 망상. 터무니없고 흔들리지 않는 자책.",
    ),
    questions: [
      "자신을 탓하거나 실패했다고 느낀 적이 있었습니까?",
      "다른 사람보다 못하다고 느낍니까?",
      "앞으로의 일을 어떻게 내다봅니까?",
    ],
    criterion: "죄책감, 열등감, 자책, 죄스러움, 후회, 파멸감 같은 생각을 평가합니다.",
  },
  {
    code: "M10",
    name: "자살 사고",
    englishName: "Suicidal Thoughts",
    anchors: madrsAnchors(
      "삶을 즐기거나 있는 그대로 받아들인다.",
      "삶에 지쳤다. 자살 생각이 잠깐 스칠 뿐이다.",
      "차라리 죽는 편이 낫겠다고 여긴다. 자살 생각이 흔하고 해결책으로 고려하지만 구체적 계획이나 의도는 없다.",
      "기회가 되면 자살하겠다는 명확한 계획이 있다. 자살을 적극적으로 준비한다.",
    ),
    questions: [
      "사는 게 지친다고 느낀 적이 있었습니까?",
      "차라리 죽는 게 낫겠다는 생각이 들었습니까? 얼마나 자주 그랬습니까?",
      "자살을 생각해 본 적이 있습니까? 구체적인 방법이나 계획을 생각했습니까?",
    ],
    criterion: "삶이 살 가치가 없다는 느낌, 자연스러운 죽음을 바라는 마음, 자살 사고와 준비 행동을 평가합니다. 자살 시도 자체는 점수에 영향을 주지 않습니다.",
  },
];

const PANSS_ITEMS: PanssItem[] = [
  { code: "P1", name: "망상", englishName: "Delusions", group: "P", definition: "사실이 아니고 반대 증거에도 흔들리지 않으며, 문화적 배경으로 설명되지 않는 믿음. 확신의 정도와 행동에 미친 영향을 함께 평가함.", example: "‘누군가 음식에 독을 탄다’고 확신해 식사를 거부하고, 근거를 물어도 흔들리지 않음." },
  { code: "P2", name: "개념의 와해", englishName: "Conceptual Disorganization", group: "P", definition: "사고의 목표지향성과 연결이 무너진 와해된 사고 과정. 우원·접선적 사고부터 연상 이완, 말비빔까지를 포함함.", example: "입원 이유를 묻자 어린 시절 이야기로 빠져 끝내 답하지 못하고, 문장 사이 연결이 보이지 않음." },
  { code: "P3", name: "환각행동", englishName: "Hallucinatory Behavior", group: "P", definition: "외부 자극으로 설명되지 않는 지각을 보고하거나, 그 지각에 반응하는 행동이 관찰되는 상태. 사고·말·행동에 미치는 영향을 함께 평가함.", example: "아무도 없는데 욕하는 목소리가 들린다고 하며, 면담 중 허공을 보고 대답하듯 중얼거림." },
  { code: "P4", name: "흥분", englishName: "Excitement", group: "P", definition: "과다활동, 긴장 고조, 자극에 대한 과민 반응 등으로 나타나는 과도한 활성화 상태.", example: "면담 내내 서성이며 큰 소리로 끼어들고, 말이 빨라 중단시키기 어려움." },
  { code: "P5", name: "과대성", englishName: "Grandiosity", group: "P", definition: "자신의 능력·지위·재산·사명을 비현실적으로 높게 평가하는 상태. 과장된 자신감부터 과대망상까지를 포함함.", example: "특별한 능력으로 국가를 구할 사명이 있다며, 유명 인사가 자신을 찾고 있다고 주장함." },
  { code: "P6", name: "의심/피해감", englishName: "Suspiciousness/Persecution", group: "P", definition: "타인이 자신에게 악의를 품고 있다는 비현실적이거나 과장된 생각. 막연한 경계와 불신부터 피해망상까지를 포함함.", example: "의료진이 자신을 속이려 한다며 질문의 이유를 캐묻고, 병원이 자신을 해치려 한다고 확신함." },
  { code: "P7", name: "적개심", englishName: "Hostility", group: "P", definition: "분노와 원망이 말·표정·행동으로 드러나는 상태. 비꼼과 적대적 태도부터 위협과 공격 행동까지를 포함함.", example: "비꼬는 말과 욕설을 하고, 주먹을 쥔 채 면담자에게 다가오며 위협함." },
  { code: "N1", name: "둔마된 정동", englishName: "Blunted Affect", group: "N", definition: "표정, 목소리, 몸짓으로 드러나는 감정 표현의 범위와 강도가 줄어든 상태(제한된 정동에서 무감동 정동까지).", example: "가족의 죽음을 이야기하면서도 표정 변화가 거의 없고 목소리가 단조로움." },
  { code: "N2", name: "감정적 위축", englishName: "Emotional Withdrawal", group: "N", definition: "일상의 사건과 사람에 대한 관심, 관여, 정서적 참여가 줄어든 상태. 면담 관찰과 함께 평소 생활에 대한 정보로 평가함.", example: "가족 면회나 병동 활동에 무관심하고, 중요한 일에도 정서적으로 관여하지 않음." },
  { code: "N3", name: "빈약한 라포", englishName: "Poor Rapport", group: "N", definition: "면담자와의 상호작용에서 공감, 개방성, 친밀감이 부족해 정서적 교류가 어려운 상태.", example: "눈맞춤을 거의 하지 않고 기계적으로 단답하며, 대화에 거리를 둠." },
  { code: "N4", name: "수동적/무감동적 사회적 위축", englishName: "Passive/Apathetic Social Withdrawal", group: "N", definition: "무감동과 동기 부족으로 사회적 상호작용과 활동에 수동적으로만 참여하는 상태.", example: "권유가 없으면 방에서 나오지 않고, 대인 활동을 스스로 시작하지 않음." },
  { code: "N5", name: "추상적 사고의 어려움", englishName: "Difficulty in Abstract Thinking", group: "N", definition: "비유, 공통점, 개념화처럼 구체적 사실을 넘어 추상적으로 사고하는 능력이 떨어진 상태(구체적 사고). 교육 수준을 고려해 평가함.", example: "‘돌다리도 두드려 보고 건너라’를 다리 건너는 방법으로만 설명하고, 사과와 배의 공통점을 ‘둘 다 깎아 먹는다’고 답함." },
  { code: "N6", name: "대화의 자발성과 흐름 부족", englishName: "Lack of Spontaneity and Flow of Conversation", group: "N", definition: "대화를 시작하고 이어가는 자발성과 흐름이 줄어 말의 양과 생산성이 감소한 상태(언어 빈곤).", example: "질문마다 한두 단어로만 답하고, 추가 질문이 없으면 대화가 이어지지 않음." },
  { code: "N7", name: "상동적 사고", englishName: "Stereotyped Thinking", group: "N", definition: "사고의 유연성과 자발성이 줄어 경직되고 반복적인 사고 틀에 머무는 상태. 질문이 바뀌어도 이전 반응을 되풀이하는 보속과 달리 사고 방식 자체가 경직됨.", example: "어떤 주제로 질문해도 같은 문구와 한 가지 관심사로 돌아가고, 다른 관점을 받아들이지 못함." },
  { code: "G1", name: "신체적 관심", englishName: "Somatic Concern", group: "G", definition: "신체 건강이나 질병에 대한 과도한 염려와 몰두. 막연한 걱정부터 확고한 신체망상까지를 포함함.", example: "검사상 이상이 없는데도 몸속에 암이 퍼졌다고 반복해서 호소함." },
  { code: "G2", name: "불안", englishName: "Anxiety", group: "G", definition: "현재나 미래에 대한 걱정, 두려움, 긴장을 주관적으로 경험하는 상태. 환자 보고를 중심으로 평가함.", example: "계속 최악의 상황을 걱정하며 가슴이 두근거리고 잠들기 어렵다고 호소함." },
  { code: "G3", name: "죄책감", englishName: "Guilt Feelings", group: "G", definition: "과거의 실제 또는 상상된 잘못에 대한 과도한 자책과 후회. 심하면 죄업망상에 이름.", example: "사소한 실수가 가족 불행의 원인이라며 용서받을 수 없다고 말함." },
  { code: "G4", name: "긴장", englishName: "Tension", group: "G", definition: "불안과 관련해 겉으로 드러나는 신체적 긴장과 운동성 표현(경직, 떨림, 발한, 안절부절).", example: "주먹을 꽉 쥐고 몸이 굳어 있으며, 손을 떨고 자세를 자주 바꿈." },
  { code: "G5", name: "매너리즘과 자세", englishName: "Mannerisms and Posturing", group: "G", definition: "일상 동작을 부자연스럽고 기이하게 과장해서 하거나(매너리즘), 이상한 자세를 취하고 유지하는 상태(자세 취하기). 목적 없는 같은 동작을 반복하는 상동증과는 구별함.", example: "악수할 때 손을 기이하게 비틀어 내밀고, 불편해 보이는 자세로 한참 서 있음." },
  { code: "G6", name: "우울", englishName: "Depression", group: "G", definition: "슬픔, 낙담, 무력감, 비관으로 나타나는 우울한 기분. 환자 보고와 관찰을 함께 반영함.", example: "즐거움을 느끼지 못하고 미래가 없다고 말하며 눈물을 보임." },
  { code: "G7", name: "운동성 지체", englishName: "Motor Retardation", group: "G", definition: "움직임과 말이 느려지고 줄어든 운동 활동의 감소(정신운동 지체).", example: "대답 전 긴 침묵이 있고, 천천히 걸으며 동작을 시작하는 데 오래 걸림." },
  { code: "G8", name: "비협조성", englishName: "Uncooperativeness", group: "G", definition: "면담자, 의료진, 가족의 요구에 적극적으로 따르지 않는 상태. 불신, 방어, 반항, 거부가 원인일 수 있음.", example: "면담 질문에 답하지 않고 검사와 투약을 반복해서 거부함." },
  { code: "G9", name: "비정상적 사고내용", englishName: "Unusual Thought Content", group: "G", definition: "기이하고 현실에서 일어날 수 없는 내용의 사고. 확신의 정도보다 내용이 얼마나 기이한지를 봄(확신은 P1 망상에서 평가).", example: "몸속에 다른 사람의 장기가 들어와 있다거나, 특정 숫자에 우주적 의미가 있다고 말함." },
  { code: "G10", name: "지남력 장애", englishName: "Disorientation", group: "G", definition: "시간, 장소, 사람, 상황을 정확히 파악하는 능력이 떨어진 상태.", example: "병원을 집이라고 하고, 날짜와 현재 상황을 반복해서 틀림." },
  { code: "G11", name: "주의력 저하", englishName: "Poor Attention", group: "G", definition: "주의를 집중·유지하거나 필요에 따라 전환하는 능력이 떨어진 상태. 주변 자극에 쉽게 산만해짐.", example: "간단한 질문 중에도 복도 소리에 주의를 빼앗겨 대화를 따라가지 못함." },
  { code: "G12", name: "판단력과 병식의 결여", englishName: "Lack of Judgment and Insight", group: "G", definition: "자신의 정신과적 상태와 치료 필요성을 인식하는 능력(병식)과, 그에 맞게 현실적인 결정을 내리는 능력(판단력)이 부족한 상태.", example: "뚜렷한 증상에도 문제가 전혀 없다고 하며 치료를 거부하고 위험한 귀가를 고집함." },
  { code: "G13", name: "의지의 장애", englishName: "Disturbance of Volition", group: "G", definition: "생각과 행동을 의도적으로 시작·지속·조절하는 능력이 떨어진 상태. 양가감정으로 결정을 내리지 못하는 경우를 포함함.", example: "기본적인 일상 과제를 결정하거나 시작하지 못해 계속 지시가 필요함." },
  { code: "G14", name: "충동조절 저하", englishName: "Poor Impulse Control", group: "G", definition: "욕구나 감정을 숙고 없이 행동으로 옮겨 통제하기 어려운 상태.", example: "사소한 자극에 갑자기 물건을 던지거나 자해를 시도함." },
  { code: "G15", name: "몰두", englishName: "Preoccupation", group: "G", definition: "내적인 생각과 감정, 자폐적 경험에 빠져 현실 지향성과 외부 접촉이 줄어든 상태. 특정 걱정거리로 대화가 돌아오는 MSE의 몰두(Preoccupation)와는 다름.", example: "면담 중 혼자 생각에 잠겨 질문을 놓치고, 주변 상황에 거의 반응하지 않음." },
  { code: "G16", name: "능동적 사회적 회피", englishName: "Active Social Avoidance", group: "G", definition: "두려움, 불신, 적대감 때문에 의도적으로 사람과 상황을 피하는 상태. 무관심에 의한 수동적 위축(N4)과 구별함.", example: "해를 입을까 두려워 가족과 의료진을 피하고, 문을 잠근 채 나오지 않음." },
];

const BPRS_ITEMS: BprsItem[] = [
  { code: "B1", name: "신체적 염려", englishName: "Somatic Concern", source: "언어적 보고", definition: "신체적 건강에 대한 관심의 정도, 신체적 질병에 대한 두려움, 건강염려증.", example: "검사상 큰 이상이 없는데도 소화가 안 되고 심장이 멎을 것 같다며 반복해서 검사를 요구함." },
  { code: "B2", name: "불안", englishName: "Anxiety", source: "언어적 보고", definition: "현재나 미래에 대한 걱정, 두려움, 지나친 근심.", example: "앞으로 무슨 일이 생길지 걱정되어 잠을 못 자고, 계속 마음이 불안하다고 호소함." },
  { code: "B3", name: "감정적 철퇴", englishName: "Emotional Withdrawal", source: "행동 관찰", definition: "자발적인 상호작용의 결여, 고립, 다른 사람과 관계를 맺는 것의 결핍.", example: "면담 중 먼저 말을 꺼내지 않고, 눈맞춤과 표정 반응이 적으며 거리를 둠." },
  { code: "B4", name: "개념적인 와해", englishName: "Conceptual Disorganization", source: "언어적 보고", definition: "사고 과정이 혼란되어 있고, 연결이 되지 않고 와해되어 있는 정도.", example: "질문과 상관없는 이야기로 비스듬히 벗어나고, 문장 사이 연결을 따라가기 어려움." },
  { code: "B5", name: "죄책감", englishName: "Guilt Feelings", source: "언어적 보고", definition: "자기 비난이나 수치심, 과거 행동에 대한 지나친 자책.", example: "오래전 사소한 일을 들어 ‘다 내 잘못이다, 벌을 받아야 한다’고 반복해서 자책함." },
  { code: "B6", name: "긴장", englishName: "Tension", source: "행동 관찰", definition: "긴장의 신체적 표현, 과잉활동성.", example: "손을 비비고 다리를 떨며, 몸이 굳은 채 자세를 자주 바꿈." },
  { code: "B7", name: "반복적 행동과 자세", englishName: "Mannerisms and Posturing", source: "행동 관찰", definition: "이상하고 기괴하며 자연스럽지 못한 동작과 운동 행동. 틱은 포함하지 않음.", example: "손가락을 기이하게 꼬는 동작을 하거나, 불편해 보이는 자세를 오래 유지함." },
  { code: "B8", name: "과대성", englishName: "Grandiosity", source: "언어적 보고", definition: "자신에 대한 과장된 생각, 오만함, 일상적이지 않은 힘과 능력에 대한 과신.", example: "자신이 특별한 사명을 받았다며 곧 큰 사업으로 세계적인 부자가 될 것이라고 말함." },
  { code: "B9", name: "우울한 정동", englishName: "Depressive Mood", source: "언어적 보고", definition: "슬픔, 의기소침함, 낙담한 기분, 염세적 태도.", example: "‘아무 희망이 없다, 사는 게 의미가 없다’고 말하며 눈물을 보임." },
  { code: "B10", name: "적대감", englishName: "Hostility", source: "언어적 보고", definition: "타인에 대한 원한이나 경멸, 호전적 태도. 평가자에 대한 태도는 비협조성에서 평가.", example: "가족과 이웃을 욕하며 ‘다들 가만두지 않겠다’고 말함." },
  { code: "B11", name: "의심", englishName: "Suspiciousness", source: "언어적 보고", definition: "불신, 다른 사람이 환자에게 악의나 차별적 의도를 가지고 있다는 믿음.", example: "주변 사람들이 자신을 감시하고 해치려 한다고 의심하며 음식에 손대지 않음." },
  { code: "B12", name: "환각 행동", englishName: "Hallucinatory Behavior", source: "언어적 보고", definition: "외부 자극이 없는데도 스스로 느끼는 지각.", example: "아무도 없는데 자신을 비난하는 목소리가 들린다고 하고, 허공을 보며 대답함." },
  { code: "B13", name: "운동 지체", englishName: "Motor Retardation", source: "행동 관찰", definition: "느린 움직임이나 말에서 시사되는 에너지 수준의 감소.", example: "질문 후 대답까지 오래 걸리고, 말과 움직임이 전반적으로 느림." },
  { code: "B14", name: "비협조성", englishName: "Uncooperativeness", source: "행동 관찰", definition: "저항, 방어적 태도, 권위에 대한 부인.", example: "면담 질문에 답하지 않거나 퉁명스럽게 거부하고, 검사에 응하지 않음." },
  { code: "B15", name: "이상한 사고 내용", englishName: "Unusual Thought Content", source: "언어적 보고", definition: "일상적이지 않으며 기괴한 사고 내용.", example: "자신의 생각이 방송으로 퍼진다거나, 몸속에 기계가 심어져 있다고 말함." },
  { code: "B16", name: "둔마된 정동", englishName: "Blunted Affect", source: "행동 관찰", definition: "감소된 정서적 어조와 정상적인 감정 강도의 감소.", example: "중요한 이야기를 할 때도 표정과 목소리 변화가 거의 없음." },
  { code: "B17", name: "흥분성", englishName: "Excitement", source: "행동 관찰", definition: "고조된 감정의 반응성, 초조, 과잉 행동.", example: "흥분해 큰 소리로 말하고 서성이며, 작은 자극에도 과하게 반응함." },
  { code: "B18", name: "지남력 장애", englishName: "Disorientation", source: "언어적 보고", definition: "시간, 장소, 사람에 대한 적절한 연상의 장애.", example: "지금 있는 곳을 집이라고 하거나 연도와 날짜를 틀림." },
];

const MSE_SECTIONS: MseSection[] = [
  {
    key: "appearance",
    title: "Appearance",
    subtitle: "General description",
    definition: "체격, 복장과 위생, 눈맞춤 및 전반적인 인상을 관찰합니다.",
    options: [
      { label: "Good hygiene", definition: "복장과 개인위생이 적절함", example: "깨끗한 옷차림, 머리·손톱이 정돈되어 있고 체취가 없음" },
      { label: "Poor hygiene", definition: "위생이나 복장 관리가 부족함", example: "며칠 씻지 않은 듯한 체취, 얼룩진 옷, 헝클어진 머리" },
      { label: "Obese / Thin build", definition: "비만하거나 마른 체형이 두드러짐", example: "복부 비만이 뚜렷하거나 광대뼈·쇄골이 드러날 정도로 마름" },
      { label: "Poor eye contact", definition: "눈맞춤을 피하거나 거의 유지하지 못함", example: "면담 내내 바닥을 보거나 면담자의 시선을 피함" },
      { label: "Guarded appearance", definition: "경계하고 방어적으로 보임", example: "팔짱을 낀 채 몸을 뒤로 빼고 면담자를 경계하듯 주시함" },
      { label: "Depressed / Anxious look", definition: "표정과 자세에서 우울·불안이 관찰됨", example: "처진 어깨와 무표정, 또는 손을 떨며 굳은 표정" },
      { label: "Looks older / younger than age", definition: "실제 나이에 비해 나이 들어 보이거나 어려 보임", example: "40대인데 60대로 보일 만큼 수척하고 주름이 깊음" },
      { label: "Signs of injury / self-harm", definition: "외상, 자해 흉터, 주사 자국 등이 관찰됨", example: "손목의 평행한 베인 흉터, 팔의 멍과 주사 자국" },
      { label: "Under physical restraint", definition: "보호대 등 신체 억제 상태에서 평가함", example: "흥분으로 양 손목 보호대를 착용한 상태에서 면담" },
    ],
  },
  {
    key: "psychomotor",
    title: "Psychomotor Behavior",
    tabTitle: "Psychomotor",
    subtitle: "Overt behavior and psychomotor activity",
    definition: "겉으로 드러나는 행동의 양과 속도, 운동성 변화를 평가합니다.",
    options: [
      { label: "Psychomotor agitation", definition: "서성임·손 비빔 등 목적 없는 활동 증가", example: "앉았다 일어섰다를 반복하고 손을 계속 비빔" },
      { label: "Psychomotor retardation", definition: "동작과 반응 시작이 전반적으로 느림", example: "질문 후 대답까지 수 초가 걸리고 걸음이 매우 느림" },
      { label: "Hyperactivity", definition: "상황에 비해 활동량이 지나치게 많음", example: "진료실 안을 계속 돌아다니며 주변 물건을 만짐" },
      { label: "Stereotypy", definition: "목적 없는 동일 행동을 반복함", example: "몸을 앞뒤로 흔드는 같은 동작을 목적 없이 반복함" },
      { label: "Tremor / Involuntary movement", definition: "떨림이나 불수의 운동이 관찰됨", example: "양손 미세 떨림, 입 주위 불수의 운동(지연성 운동이상 의심)" },
      { label: "Catatonic feature", definition: "강직·함구·기이한 자세 등 긴장성 소견", example: "들어 올린 팔을 수 분간 그대로 유지하고, 말을 걸어도 반응하지 않음" },
      { label: "Negativism", definition: "지시나 외부 자극에 이유 없이 저항하거나 반대로 행동함. 긴장증 징후", example: "팔을 들어 보라고 하면 오히려 몸에 붙이고, 손을 내밀면 뒤로 뺌" },
      { label: "Waxy flexibility / Catalepsy", definition: "검사자가 만든 자세를 그대로 오래 유지함. 긴장증 징후", example: "들어 올려 놓은 팔을 1분 넘게 그 자세로 유지함" },
      { label: "Echopraxia", definition: "검사자의 동작을 자동적으로 따라 함. 긴장증 징후", example: "면담자가 머리를 긁으면 환자도 곧바로 같은 동작을 함" },
    ],
  },
  {
    key: "attitude",
    title: "Attitude toward the Interviewer",
    tabTitle: "Attitude",
    definition: "면담자와 평가 과정에 대한 협조성, 경계, 적대성을 봅니다.",
    options: [
      { label: "Cooperative", definition: "면담에 자발적이고 적절하게 협조함", example: "질문에 성실히 답하고 검사와 처치에 응함" },
      { label: "Defensive", definition: "자신을 보호하려 질문을 피하거나 최소화함", example: "“별일 아니에요, 그냥 피곤해서요”라며 증상을 축소함" },
      { label: "Guarded / Suspicious", definition: "의도를 의심하며 정보를 제한함", example: "“왜 그걸 물어보세요? 어디에 기록하는 거예요?”라고 되물음" },
      { label: "Non-cooperative", definition: "질문·검사·면담 요구에 응하지 않음", example: "질문에 답하지 않고 활력징후 측정을 거부함" },
      { label: "Hostile", definition: "분노·위협·적대적 태도가 드러남", example: "언성을 높이며 “당장 집에 보내 줘”라고 위협함" },
      { label: "Withdrawn", definition: "상호작용을 피하고 정서적으로 물러남", example: "고개를 숙인 채 단답만 하고 대화를 이어가지 않음" },
    ],
  },
  {
    key: "speech",
    title: "Speech",
    definition: "발화량, 속도, 음량, 유창성 및 반응 잠복기를 평가합니다.",
    options: [
      { label: "Normal speech", definition: "속도·양·음량이 적절함", example: "자연스러운 속도와 크기로 질문에 맞게 대답함" },
      { label: "Decreased verbal productivity", definition: "말의 양이 적고 단답형 반응이 많음", example: "“네”, “몰라요” 등 한두 단어로만 대답함" },
      { label: "Pressured speech", definition: "빠르고 멈추기 어려울 정도로 말이 많음", example: "끼어들 틈 없이 빠르게 말하고 중단시키기 어려움" },
      { label: "Slow / Latent response", definition: "말이 느리거나 대답까지 시간이 오래 걸림", example: "질문 후 5초 이상 지나서야 대답을 시작함" },
      { label: "Decreased tone / volume", definition: "목소리의 억양이나 음량이 감소함", example: "가까이 다가가야 들릴 만큼 작고 단조로운 목소리" },
      { label: "Loud speech", definition: "상황에 비해 목소리가 지나치게 큼", example: "조용한 진료실에서도 복도까지 들리게 말함" },
      { label: "Mutism", definition: "말할 수 있으나 거의 또는 전혀 말하지 않음", example: "의식은 명료하지만 질문에 전혀 말로 답하지 않음" },
      { label: "Dysarthria", definition: "발음이 불분명하거나 어눌함. 신경학적·약물 원인을 고려함", example: "혀가 꼬인 듯 발음이 뭉개짐 (음주·약물 중독, 뇌졸중 감별)" },
      { label: "Aphasia / Word-finding difficulty", definition: "말을 이해하거나 단어를 찾아 표현하는 데 장애가 있음", example: "물건 이름을 대지 못하고 “그거, 그 쓰는 거”라고 돌려 말함" },
      { label: "Neologism", definition: "환자만 의미를 아는 새로운 단어를 만들어 씀", example: "“머리에 ‘뇌전파칩’이 들어와요”처럼 없는 단어를 반복해서 씀" },
      { label: "Echolalia", definition: "상대가 한 말이나 단어를 의미와 상관없이 그대로 따라 말함", example: "“이름이 뭐예요?”라고 물으면 “이름이 뭐예요”라고 되풀이함" },
    ],
  },
  {
    key: "mood",
    title: "Mood",
    subtitle: "Pervasive and sustained emotion",
    definition: "환자가 주관적으로 보고하는 지속적인 내적 감정 상태입니다.",
    options: [
      { label: "Euthymic", definition: "뚜렷한 우울·고양 없이 안정된 기분", example: "“기분은 평소랑 비슷해요”" },
      { label: "Depressed", definition: "지속적인 슬픔·의욕 저하·비관", example: "“하루 종일 우울하고 아무 의욕이 없어요”" },
      { label: "Anxious", definition: "걱정과 두려움, 긴장이 지속됨", example: "“무슨 일이 생길 것 같아서 계속 불안해요”" },
      { label: "Angry / Irritable", definition: "분노가 있거나 쉽게 짜증이 남", example: "“사람들이 다 짜증 나요, 건드리면 터질 것 같아요”" },
      { label: "Elated / Expansive / Euphoric", definition: "지나치게 고양되고 낙관적이며 들뜬 기분", example: "“요즘 기분이 날아갈 것 같아요, 뭐든 할 수 있어요”" },
      { label: "Empty / Guilty", definition: "공허감이나 과도한 죄책감을 느낌", example: "“속이 텅 빈 것 같아요”, “다 제 잘못이에요”" },
      { label: "Hopeless / Futile", definition: "희망이 없고 어떤 노력도 소용없다고 느낌", example: "“뭘 해도 나아지지 않을 거예요”" },
      { label: "Anhedonic", definition: "평소 즐기던 활동에서 즐거움을 느끼지 못함", example: "“좋아하던 낚시도 이제 아무 재미가 없어요”" },
      { label: "Alexithymic", definition: "자신의 감정을 알아차리거나 표현하기 어려움", example: "기분을 물으면 “잘 모르겠어요, 그냥 몸이 안 좋아요”라고만 함" },
    ],
  },
  {
    key: "affect",
    title: "Affect",
    subtitle: "Outward expression of inner experience",
    definition: "표정, 목소리, 몸짓으로 관찰되는 감정의 범위와 안정성입니다.",
    options: [
      { label: "Full range", definition: "상황에 맞는 다양한 정서 표현", example: "웃을 때와 슬픈 이야기를 할 때 표정이 자연스럽게 달라짐" },
      { label: "Restricted affect", definition: "정서 표현의 범위가 다소 제한됨", example: "표정 변화는 있으나 폭이 좁고 미소가 드묾" },
      { label: "Blunted affect", definition: "정서 표현의 강도와 반응이 현저히 감소함", example: "가족의 죽음을 이야기할 때도 표정 변화가 미미함" },
      { label: "Flat affect", definition: "표정·목소리의 정서 표현이 거의 없음", example: "면담 내내 표정과 억양의 변화가 거의 없음" },
      { label: "Dysphoric", definition: "불쾌하고 괴로운 정서가 두드러짐", example: "찡그린 표정으로 괴로움을 호소하며 한숨을 자주 쉼" },
      { label: "Irritable", definition: "쉽게 짜증 내는 정서 표현", example: "사소한 질문에도 인상을 쓰며 퉁명스럽게 답함" },
      { label: "Labile", definition: "정서가 빠르고 예측하기 어렵게 변함", example: "웃다가 갑자기 울음을 터뜨리는 등 몇 분 사이에 정서가 급변함" },
      { label: "Inappropriate / Incongruent", definition: "상황 또는 보고된 기분과 정서 표현이 맞지 않음", example: "자해 이야기를 하면서 웃음" },
    ],
  },
  {
    key: "thoughtForm",
    title: "Form & Continuity of Thought",
    tabTitle: "Thought form",
    definition: "사고의 속도·생산성·논리적 연결과 목표지향성을 평가합니다.",
    options: [
      { label: "Coherent / Relevant", definition: "사고가 논리적이고 질문에 적절히 답함", example: "질문에 논리적으로 연결된 답을 함" },
      { label: "Flight of ideas / Rapid thinking", definition: "연상에 따라 주제가 빠르게 이동함", example: "“병원 벽이 하얗네요… 하얀 눈… 스키장 사업을 하면…”처럼 연상을 따라 주제가 빠르게 바뀜" },
      { label: "Slow / Hesitant thinking", definition: "사고 진행이 느리거나 머뭇거림", example: "생각을 정리하는 데 오래 걸리고 말하다 자주 멈춤" },
      { label: "Loose association", definition: "생각 사이의 논리적 연결이 약해짐", example: "“밥을 먹었는데 하늘의 전파가 정부 번호라서요”처럼 생각 사이의 연결이 끊김" },
      { label: "Tangential", definition: "질문의 핵심에 도달하지 않고 빗나감", example: "방문 이유를 물으면 어린 시절 이야기로 빠져 끝내 답하지 않음" },
      { label: "Circumstantial", definition: "불필요한 세부를 거치지만 결국 핵심에 도달함", example: "긴 세부 설명을 거친 끝에 결국 질문에 답함" },
      { label: "Thought blocking", definition: "말이나 생각의 흐름이 갑자기 멈춤", example: "말하던 도중 갑자기 멈추고 “무슨 말 하려 했는지 잊었어요”라고 함" },
      { label: "Distractibility", definition: "주변 자극에 쉽게 사고 흐름이 끊김", example: "복도 소리나 모니터 알람에 매번 주의를 빼앗겨 대화가 끊김" },
      { label: "Perseveration", definition: "질문이 바뀌어도 같은 단어나 생각을 반복함", example: "이름을 물어도 날짜를 물어도 계속 “병원이요”라고 답함" },
      { label: "Clang association", definition: "뜻보다 소리의 비슷함에 따라 단어가 이어짐", example: "“밥, 법, 봅, 뱁… 법원에 가야 해요”" },
      { label: "Word salad / Incoherence", definition: "단어나 구절이 의미 연결 없이 나열되어 이해할 수 없음", example: "“파란 시계 먹는 정부 하늘 계단 아니요”" },
      { label: "Poverty of thought content", definition: "말의 양은 충분하지만 전달되는 정보가 거의 없음", example: "길게 말하지만 모호하고 반복적이어서 내용이 남지 않음" },
    ],
  },
  {
    key: "thoughtContent",
    title: "Content of Thought",
    tabTitle: "Thought content",
    definition: "사고가 집중되는 주제와 망상·관계사고·자살사고 등을 확인합니다.",
    options: [
      { label: "Preoccupation", definition: "특정 걱정이나 주제에 반복적으로 몰두함", example: "무엇을 묻든 빚 문제 이야기로 계속 되돌아옴" },
      { label: "Hopelessness / Worthlessness", definition: "미래 희망이나 자기 가치가 없다고 느낌", example: "“저는 아무 쓸모없는 사람이에요”" },
      { label: "Self-blame / Regret", definition: "자신을 과도하게 탓하고 후회함", example: "“그때 제가 막았어야 했는데”라며 반복해서 자책함" },
      { label: "Delusion", definition: "근거가 없고 교정되지 않는 확고한 믿음", example: "“이웃이 도청기로 저를 감시해요”라고 반박에도 확신함" },
      { label: "Persecutory delusion", definition: "누군가 자신을 해치거나 감시·음모를 꾸민다는 확신", example: "“국정원이 저를 미행하고 음식에 독을 타요”" },
      { label: "Grandiose delusion", definition: "특별한 능력·지위·사명을 지녔다는 확신", example: "“저는 신에게 선택받아 세계 경제를 구할 사람이에요”" },
      { label: "Jealous delusion", definition: "배우자나 연인이 부정하다는 근거 없는 확신", example: "“아내가 바람을 피워요, 머리카락 방향이 바뀐 게 증거예요”" },
      { label: "Somatic / Nihilistic delusion", definition: "신체 이상이 있거나 자신·세계가 존재하지 않는다는 확신", example: "“내장이 다 썩어 없어졌어요”, “저는 이미 죽었어요”" },
      { label: "Erotomanic delusion", definition: "유명인 등 다른 사람이 자신을 사랑한다는 확신", example: "“그 가수가 방송에서 저에게 신호를 보내요”" },
      { label: "Thought broadcasting / insertion / withdrawal", definition: "생각이 남에게 전해지거나, 외부에서 주입·탈취된다고 느낌", example: "“제 생각이 방송으로 다 퍼져요”, “누가 제 생각을 빼가요”" },
      { label: "Delusional perception", definition: "정상적으로 지각한 대상에 갑자기 이해할 수 없는 특별한 의미를 부여해 망상이 생김", example: "“신호등이 빨간색으로 바뀌는 걸 보고 제가 선택받은 사람이라는 걸 알았어요”" },
      { label: "Delusional mood", definition: "주변이 미묘하게 변했고 무언가 불길하고 의미심장한 일이 일어난다고 느끼지만 무엇인지 말하지 못함", example: "“요즘 모든 게 이상해요, 뭔가 일어나고 있는데 그게 뭔지 모르겠어요”" },
      { label: "Idea of reference", definition: "무관한 사건이 자신과 관련 있다고 느낌", example: "“TV 뉴스가 제 이야기를 하고 있어요”" },
      { label: "Ideas of influence", definition: "외부 힘이 자신의 생각·행동에 영향을 준다고 느낌", example: "“누군가 제 생각을 조종해서 몸을 움직이게 해요”" },
      { label: "Obsession", definition: "원치 않는 생각이 반복해서 떠올라 불안을 일으킴. 본인도 불합리하다고 느낌", example: "“손에 균이 묻었을 것 같은 생각이 계속 떠올라 하루 50번 씻어요”" },
      { label: "Overvalued idea", definition: "망상 수준은 아니지만 비합리적인 신념을 지나치게 고수함", example: "“이 건강식품만 먹으면 암이 낫는다”며 반박에 조금 흔들리면서도 고집함" },
      { label: "Phobia", definition: "특정 대상·상황에 대한 비합리적이고 지속적인 두려움", example: "“엘리베이터를 타면 숨이 막혀서 15층을 계단으로 다녀요”" },
      { label: "Suicidal ideation / plan", definition: "죽고 싶은 생각 또는 구체적 계획이 있음", example: "“약을 모아 두었어요, 주말에 먹으려고 했어요”" },
      { label: "Homicidal ideation / plan", definition: "타인을 해치려는 생각 또는 계획이 있음", example: "“그 사람을 가만두지 않을 거예요, 칼도 준비했어요”" },
    ],
  },
  {
    key: "perception",
    title: "Perceptual Disturbance",
    definition: "외부 자극과 맞지 않는 지각 경험 및 현실감의 변화를 확인합니다.",
    options: [
      { label: "No perceptual disturbance", definition: "뚜렷한 지각 이상이 보고·관찰되지 않음", example: "환청·환시를 부인하고, 내적 자극에 반응하는 행동도 관찰되지 않음" },
      { label: "Auditory hallucination", definition: "외부 소리 없이 목소리나 소리를 들음", example: "“아무도 없는데 제 욕을 하는 목소리가 들려요”" },
      { label: "Visual hallucination", definition: "실제 자극 없이 사람이나 형상을 봄", example: "“방 구석에 검은 형체가 서 있어요” (섬망·물질 관련 시 흔함)" },
      { label: "Command hallucination", definition: "특정 행동을 지시하는 환청을 경험함", example: "“죽으라고 시키는 목소리가 들려요”" },
      { label: "Tactile hallucination", definition: "실제 자극 없이 피부에 무언가 닿거나 기어다니는 느낌", example: "“피부 밑에 벌레가 기어다녀요” (알코올 금단·자극제 중독 시 흔함)" },
      { label: "Olfactory / Gustatory hallucination", definition: "실제로 없는 냄새나 맛을 느낌", example: "“어디서 고무 타는 냄새가 나요” (측두엽 뇌전증 등 기질적 원인 감별)" },
      { label: "Pseudohallucination", definition: "생생한 지각 경험이지만 바깥 공간이 아니라 마음속 공간에서 일어나는 것으로 경험됨", example: "“귀로 들리는 건 아닌데 머릿속에서 엄마 목소리가 또렷하게 들려요”" },
      { label: "Responding to internal stimuli", definition: "환각을 보고하지 않아도 환각에 반응하는 듯한 행동이 관찰됨", example: "허공을 보며 혼잣말을 하거나 갑자기 고개를 돌려 대답함" },
      { label: "Illusion", definition: "실제 자극을 다른 것으로 잘못 지각함", example: "벽의 얼룩을 사람 얼굴로 봄" },
      { label: "Depersonalization", definition: "자신이 낯설거나 자신과 분리된 듯 느낌", example: "“제 몸이 제 것이 아닌 것 같아요”" },
      { label: "Derealization", definition: "주변 세계가 비현실적이거나 낯설게 느껴짐", example: "“세상이 꿈속처럼 흐릿하고 가짜 같아요”" },
    ],
  },
  {
    key: "cognition",
    title: "Sensorium & Cognition",
    definition: "각성도, 지남력, 집중력·계산, 원격·최근·즉각 기억을 평가합니다.",
    options: [
      { label: "Alertness intact", definition: "명료하게 깨어 있고 자극에 적절히 반응함", example: "부르면 즉시 반응하고 면담 내내 깨어 있음" },
      { label: "Drowsy / Fluctuating", definition: "졸리거나 의식 수준이 변동함", example: "면담 중 자꾸 졸고, 시간에 따라 명료도가 달라짐" },
      { label: "Stupor / Obtunded", definition: "강한 자극에만 잠깐 반응함", example: "큰 소리로 부르거나 흔들어야 잠시 눈을 뜨고 곧 다시 잠듦" },
      { label: "Orientation intact", definition: "시간·장소·사람을 정확히 파악함", example: "오늘 날짜, 이곳이 병원이라는 것, 동행한 사람을 정확히 말함" },
      { label: "Disoriented", definition: "시간·장소·사람 중 하나 이상을 틀림", example: "병원을 집이라고 하거나 연도를 틀리게 말함" },
      { label: "Concentration intact", definition: "주의 집중과 간단한 계산이 가능함", example: "100에서 7씩 연속 빼기를 5회 정확히 수행함" },
      { label: "Impaired concentration", definition: "주의를 유지하거나 계산하기 어려움", example: "100-7 연속 빼기를 두 번째부터 틀리거나 요일 거꾸로 말하기를 못 함" },
      { label: "Memory intact", definition: "원격·최근·즉각 기억이 보존됨", example: "단어 3개를 5분 뒤 모두 회상함" },
      { label: "Impaired memory", definition: "원격·최근·즉각 기억 중 저하가 확인됨", example: "단어 3개 중 1개만 회상하거나 오늘 아침 일을 기억하지 못함" },
      { label: "Confabulation", definition: "기억의 빈자리를 거짓 기억으로 채우며, 본인은 거짓말이라는 자각이 없음", example: "입원 중인데 “어제 친구들과 낚시를 다녀왔어요”라고 구체적으로 이야기함" },
      { label: "Abstraction intact", definition: "속담 풀이나 공통점 질문에 추상적으로 답함", example: "사과와 배의 공통점을 “과일”이라고 답함" },
      { label: "Concrete thinking", definition: "추상적 의미를 파악하지 못하고 문자 그대로 해석함", example: "“돌다리도 두드려 보고 건너라”를 “다리가 무너질까 봐요”라고 풀이함" },
      { label: "Fund of knowledge appropriate", definition: "교육 수준에 맞는 일반 상식을 갖추고 있음", example: "현 대통령이나 최근 주요 뉴스를 교육 수준에 맞게 답함" },
    ],
  },
  {
    key: "impulse",
    title: "Impulse Control",
    tabTitle: "Impulse control",
    definition: "성적·공격적·기타 충동을 조절하는 능력을 면담 중 행동과 최근 병력으로 평가합니다.",
    options: [
      { label: "Impulse control intact", definition: "면담 중 충동적 행동 없이 스스로 조절함", example: "화가 나는 이야기에도 목소리를 낮추고 자리를 지킴" },
      { label: "Impaired impulse control", definition: "충동을 참지 못하고 바로 행동으로 옮김", example: "질문 중 갑자기 일어나 문을 발로 차고 나가려 함" },
      { label: "Aggressive behavior", definition: "사람이나 물건에 대한 공격적 행동", example: "응급실 도착 후 보안요원을 밀치고 의자를 던짐" },
      { label: "Self-harm impulse", definition: "면담 중 또는 최근의 자해 충동이나 행동", example: "면담 도중 손톱으로 팔을 긁어 상처를 냄" },
      { label: "Disinhibition", definition: "사회적으로 부적절한 말과 행동을 억제하지 못함", example: "처음 만난 간호사에게 성적인 농담을 반복함" },
    ],
  },
  {
    key: "insight",
    title: "Insight",
    definition: "현재 증상과 질병, 치료 필요성에 대한 이해 수준입니다.",
    options: [
      { label: "Good insight", definition: "증상과 질병을 이해하고 치료 필요성을 인정함", example: "“우울증이 재발한 것 같아요, 치료받고 싶어요”" },
      { label: "Partial insight", definition: "일부 문제는 인정하지만 원인·치료 이해가 제한됨", example: "“힘든 건 맞지만 약은 필요 없어요”" },
      { label: "Poor insight", definition: "문제 인식이 매우 제한되고 치료 필요성을 부정함", example: "“가족이 과민 반응하는 거예요, 저는 멀쩡해요”" },
      { label: "No insight", definition: "질병과 증상의 존재를 전혀 인정하지 않음", example: "“저는 아무 문제 없어요, 왜 여기 있어야 하죠?”" },
    ],
  },
  {
    key: "judgment",
    title: "Judgement",
    definition: "현실을 검토하고 안전하고 합리적인 결정을 내리는 능력입니다.",
    options: [
      { label: "Intact judgement", definition: "상황과 결과를 고려해 적절한 결정을 내림", example: "“오늘 혼자 있으면 위험할 것 같으니 보호자와 함께 있을게요”" },
      { label: "Partially impaired", definition: "일부 상황에서 결과 예측과 결정이 제한됨", example: "치료가 필요하다는 것은 알지만 귀가 후에도 술을 계속 마시겠다고 함" },
      { label: "Impaired judgement", definition: "위험과 결과를 고려한 합리적 결정이 어려움", example: "고열·탈수 상태인데도 수액을 거부하고 걸어서 귀가하겠다고 고집함" },
    ],
  },
  {
    key: "reliability",
    title: "Reliability",
    definition: "환자 진술을 얼마나 믿을 수 있는지 보호자 진술·기록과의 일치 여부로 평가합니다.",
    options: [
      { label: "Reliable", definition: "진술이 일관되고 보호자 진술·기록과 일치함", example: "복용 약과 입원력 진술이 의무기록과 일치함" },
      { label: "Partially reliable", definition: "일부 진술이 맞지 않거나 축소·과장됨", example: "음주량을 “조금”이라고 하지만 보호자는 매일 소주 2병이라고 함" },
      { label: "Unreliable", definition: "증상, 인지 저하 또는 의도 때문에 진술을 믿기 어려움", example: "혼돈 상태로 같은 질문에 매번 다른 답을 함" },
      { label: "Collateral information obtained", definition: "보호자·경찰·이전 기록 등 다른 출처의 정보를 확인함", example: "동반한 배우자와 119 구급대원에게서 내원 경위를 확인함" },
    ],
  },
];

// MSE 소견 이름 → 소속 영역. 평가척도 문항에서 관련 MSE 소견으로 이동할 때 씁니다.
const MSE_SECTION_OF: Record<string, string> = Object.fromEntries(
  MSE_SECTIONS.flatMap((section) => section.options.map((option) => [option.label, section.key])),
);

const CSSRS_IDEATION_ITEMS: CssrsIdeationItem[] = [
  {
    key: "cssrsWishToBeDead",
    level: 1,
    title: "죽고 싶은 소망",
    definition: "죽고 싶거나 더 이상 살고 싶지 않다는 수동적 바람.",
    question: "마지막 방문 이후 죽고 싶거나, 잠든 뒤 깨어나지 않았으면 좋겠다고 생각한 적이 있습니까?",
  },
  {
    key: "cssrsSuicidalThought",
    level: 2,
    title: "비특이적 적극적 자살사고",
    definition: "방법·의도·계획은 정하지 않았지만 스스로 목숨을 끊는 것을 생각함.",
    question: "마지막 방문 이후 실제로 자살을 생각한 적이 있습니까?",
  },
  {
    key: "cssrsMethod",
    level: 3,
    title: "방법을 생각한 자살사고",
    definition: "구체적인 실행 계획이나 의도는 없지만 한 가지 이상의 방법을 생각함.",
    question: "어떤 방법으로 실행할지 생각했으나 구체적인 계획이나 실행 의도는 없었습니까?",
  },
  {
    key: "cssrsIntent",
    level: 4,
    title: "계획 없이 실행 의도가 있는 자살사고",
    definition: "구체적 계획은 없지만 생각을 실행에 옮길 의도가 어느 정도 있음.",
    question: "구체적인 계획은 없더라도 실제로 실행할 의도가 어느 정도 있었습니까?",
  },
  {
    key: "cssrsPlanIntent",
    level: 5,
    title: "구체적 계획과 의도가 있는 자살사고",
    definition: "방법·시간·장소 등 계획의 전부 또는 일부를 세웠고 실행 의도도 있음.",
    question: "구체적인 자살 계획을 세웠으며 이를 실행할 의도가 있었습니까?",
  },
];

const CSSRS_INTENSITY_ITEMS: CssrsIntensityItem[] = [
  {
    key: "cssrsFrequency",
    title: "빈도",
    question: "가장 심각한 자살사고가 얼마나 자주 있었습니까?",
    options: [
      { value: "1", label: "1 · 일주일에 한 번 미만" },
      { value: "2", label: "2 · 일주일에 한 번" },
      { value: "3", label: "3 · 일주일에 2~5번" },
      { value: "4", label: "4 · 매일 또는 거의 매일" },
      { value: "5", label: "5 · 매일 여러 번" },
    ],
  },
  {
    key: "cssrsDuration",
    title: "지속 시간",
    question: "한번 시작된 생각이 얼마나 오래 지속되었습니까?",
    options: [
      { value: "1", label: "1 · 몇 초~몇 분" },
      { value: "2", label: "2 · 1시간 미만" },
      { value: "3", label: "3 · 1~4시간" },
      { value: "4", label: "4 · 4~8시간" },
      { value: "5", label: "5 · 8시간 이상 또는 지속적" },
    ],
  },
  {
    key: "cssrsControllability",
    title: "통제 가능성",
    question: "원할 때 자살사고를 중단하거나 통제할 수 있었습니까?",
    options: [
      { value: "0", label: "0 · 통제하려고 노력하지 않음" },
      { value: "1", label: "1 · 쉽게 통제 가능" },
      { value: "2", label: "2 · 거의 어렵지 않음" },
      { value: "3", label: "3 · 약간 어려움" },
      { value: "4", label: "4 · 많이 어려움" },
      { value: "5", label: "5 · 통제할 수 없음" },
    ],
  },
  {
    key: "cssrsDeterrents",
    title: "저지 요인",
    question: "가족·종교·죽음에 대한 두려움 등 실행을 막는 요인이 있었습니까?",
    options: [
      { value: "0", label: "0 · 해당 없음" },
      { value: "1", label: "1 · 확실한 저지 요인 있음" },
      { value: "2", label: "2 · 저지 요인이 있는 것 같음" },
      { value: "3", label: "3 · 확실하지 않음" },
      { value: "4", label: "4 · 저지 요인이 없는 것 같음" },
      { value: "5", label: "5 · 저지 요인이 분명히 없음" },
    ],
  },
  {
    key: "cssrsReasons",
    title: "자살사고의 이유",
    question: "타인의 반응을 얻으려는 목적과 고통을 끝내려는 목적 중 어느 쪽에 가까웠습니까?",
    options: [
      { value: "0", label: "0 · 해당 없음" },
      { value: "1", label: "1 · 전적으로 타인의 반응을 얻기 위함" },
      { value: "2", label: "2 · 주로 타인의 반응을 얻기 위함" },
      { value: "3", label: "3 · 두 이유가 비슷함" },
      { value: "4", label: "4 · 주로 고통을 끝내기 위함" },
      { value: "5", label: "5 · 전적으로 고통을 끝내기 위함" },
    ],
  },
];

const CSSRS_BEHAVIOR_ITEMS: CssrsBehaviorItem[] = [
  {
    key: "cssrsActualAttempt",
    countKey: "cssrsActualAttemptCount",
    title: "실제 자살기도",
    definition: "조금이라도 죽으려는 의도가 동반된 잠재적 자해행동. 실제 손상 발생 여부와 무관합니다.",
  },
  {
    key: "cssrsInterruptedAttempt",
    countKey: "cssrsInterruptedAttemptCount",
    title: "방해된 기도",
    definition: "자해행동을 시작하려 했으나 다른 사람이나 외부 상황 때문에 실행 전에 중단된 경우.",
  },
  {
    key: "cssrsAbortedAttempt",
    countKey: "cssrsAbortedAttemptCount",
    title: "중단된 기도",
    definition: "자해행동을 시작하려 했으나 실제 실행 전에 본인이 스스로 중단한 경우.",
  },
  {
    key: "cssrsPreparatoryBehavior",
    title: "준비 행위",
    definition: "수단 확보, 약물 수집, 유서 작성, 물건 나눠주기 등 생각을 넘어선 준비행동.",
  },
  {
    key: "cssrsNssi",
    title: "비자살적 자해행동",
    definition: "죽으려는 의도 없이 긴장 완화·감정 조절 등의 목적으로 한 자해행동.",
  },
];

const HISTORY_FIELDS = [
  ["chiefComplaint", "주호소", "환자의 표현을 가능한 그대로 기록하고, 발병 시기와 최근 악화 시기를 함께 기재", 3],
  ["presentIllness", "현병력", "증상 시작, 경과, 악화 요인, 기능 변화, 응급실 방문 경위", 5],
  ["pastHistory", "과거력", "정신과 진단·입원·자해/자살시도, 신체질환, 약물 및 순응도", 4],
  ["familyHistory", "가족력", "정신질환, 자살, 물질사용, 주요 유전·신체질환", 3],
  ["substanceHistory", "물질사용력", "알코올, 담배, 카페인, 처방약·불법약물의 종류/양/최근 사용", 3],
] as const;

const sections = [
  ["patient", "환자 정보"],
  ["risk", "위험도"],
  ["history", "병력"],
  ["mse", "정신상태검사"],
  ["scales", "평가척도"],
  ["ddx", "감별진단"],
  ["dsm", "DSM 진단"],
  ["summary", "평가 요약"],
] as const;

// 평가척도 섹션의 하위섹션
const SCALE_SUBSECTIONS = [
  ["phq9", "PHQ-9"],
  ["hamd", "HAM-D"],
  ["madrs", "MADRS"],
  ["ymrs", "YMRS"],
  ["panss", "PANSS"],
  ["bprs", "BPRS"],
] as const;
const SCALE_IDS: readonly string[] = SCALE_SUBSECTIONS.map(([id]) => id);
// 스크롤 위치 추적에 쓰는 순서: 평가척도 섹션 바로 뒤에 하위섹션이 이어집니다.
const TRACKED_IDS: string[] = sections.flatMap(([id]) => (id === "scales" ? [id, ...SCALE_IDS] : [id]));
// 내비게이션에 고정 표시하는 환자 요약의 성별 약어
const SEX_SHORT: Record<string, string> = { 남성: "M", 여성: "F", "기타/미상": "기타" };

/** 하위섹션이면 상위 섹션 id를, 아니면 그대로 돌려줍니다. */
const topLevelOf = (id: string) => (SCALE_IDS.includes(id) ? "scales" : id);

export default function Home() {
  const assetBasePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
  const [form, setForm] = useState<FormState>({});
  // 사이드 메뉴의 평가척도 하위 목록은 접어 두고, 평가척도를 누르면 펼칩니다.
  const [scalesNavOpen, setScalesNavOpen] = useState(false);
  // MSE 학습 모드: 켜면 소견별 학습 노트와 비교 카드를 보여 줍니다.
  const [mseLearning, setMseLearning] = useState(false);
  const [openMseNotes, setOpenMseNotes] = useState<Record<string, boolean>>({});
  const [scores, setScores] = useState<ScoreMap>(() => emptyScores(PANSS_ITEMS));
  const [bprsScores, setBprsScores] = useState<ScoreMap>(() => emptyScores(BPRS_ITEMS));
  const [phqScores, setPhqScores] = useState<ScoreMap>(() => emptyScores(PHQ_ITEMS));
  const [ymrsScores, setYmrsScores] = useState<ScoreMap>(() => emptyScores(YMRS_ITEMS));
  const [hamdScores, setHamdScores] = useState<ScoreMap>(() => emptyScores(HAMD_ITEMS));
  const [madrsScores, setMadrsScores] = useState<ScoreMap>(() => emptyScores(MADRS_ITEMS));
  const [mseSelections, setMseSelections] = useState<MseFindings>({});
  const [activeMseSection, setActiveMseSection] = useState(MSE_SECTIONS[0].key);
  const [activeYmrsItem, setActiveYmrsItem] = useState(YMRS_ITEMS[0].code);
  const [activeHamdItem, setActiveHamdItem] = useState(HAMD_ITEMS[0].code);
  const [activeMadrsItem, setActiveMadrsItem] = useState(MADRS_ITEMS[0].code);
  const [activeGroup, setActiveGroup] = useState<"P" | "N" | "G">("P");
  const [ddxCategory, setDdxCategory] = useState<DdxCategory | "all">("all");
  const [ddxSymptom, setDdxSymptom] = useState<DdxSymptom | null>(null);
  // 질환 카드 펼침 여부. 직접 펼치거나 접기 전에는 '의심'으로 표시한 질환만 펼쳐 보입니다.
  const [ddxExpanded, setDdxExpanded] = useState<Record<string, boolean>>({});
  // 척도별 펼침 여부. 직접 펼치거나 접기 전에는 평가를 시작한 척도만 펼쳐 보입니다.
  const [scaleExpanded, setScaleExpanded] = useState<Record<string, boolean>>({});
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copyTimer = useRef<number | undefined>(undefined);
  const [activeSection, setActiveSection] = useState<string>(sections[0][0]);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [undoDraft, setUndoDraft] = useState<Draft | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);

  const draft = useMemo<Draft>(
    () => ({ form, mseSelections, scores, bprsScores, phqScores, ymrsScores, hamdScores, madrsScores }),
    [bprsScores, form, hamdScores, madrsScores, mseSelections, phqScores, scores, ymrsScores],
  );
  const hasContent = useMemo(() => draftHasContent(draft), [draft]);

  const applyDraft = useCallback((next: Draft) => {
    setForm(next.form);
    setMseSelections(next.mseSelections);
    setScores(next.scores);
    setBprsScores(next.bprsScores);
    setPhqScores(next.phqScores);
    setYmrsScores(next.ymrsScores);
    setHamdScores(next.hamdScores);
    setMadrsScores(next.madrsScores);
  }, []);

  // 새로고침·실수로 인한 이탈 후에도 같은 탭에서 이어서 작성할 수 있도록 복원합니다.
  useEffect(() => {
    const saved = readDraft();
    /* eslint-disable react-hooks/set-state-in-effect -- sessionStorage는 브라우저에서만 읽을 수 있어 마운트 후 복원합니다. */
    if (saved && draftHasContent(saved)) {
      applyDraft(saved);
      setDraftRestored(true);
    }
    setDraftReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [applyDraft]);

  useEffect(() => {
    if (!draftReady) return;
    try {
      if (hasContent) {
        window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      } else {
        window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // 저장 공간을 쓸 수 없는 환경(사생활 보호 모드 등)에서는 임시 저장 없이 동작합니다.
    }
  }, [draft, draftReady, hasContent]);

  useEffect(() => {
    if (!hasContent) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [hasContent]);

  useEffect(() => () => {
    window.clearTimeout(undoTimer.current);
    window.clearTimeout(copyTimer.current);
  }, []);

  // 화면 상단 35% 지점을 지난 마지막 섹션을 현재 위치로 표시합니다.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = window.innerHeight * 0.35;
      let current: string = sections[0][0];
      for (const id of TRACKED_IDS) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= marker) current = id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = sections[sections.length - 1][0];
      setActiveSection(current);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // 모바일 가로 메뉴에서 현재 섹션 버튼이 보이도록 가운데로 옮깁니다.
  useEffect(() => {
    const container = mobileNavRef.current;
    if (!container || container.offsetParent === null) return;
    const button = container.querySelector<HTMLElement>(`[data-section="${topLevelOf(activeSection)}"]`);
    if (!button) return;
    container.scrollTo({
      left: button.offsetLeft - (container.clientWidth - button.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [activeSection]);

  const setField = (key: string, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  // 같은 소견을 다시 누르면 미평가로 돌아갑니다.
  const toggleFormValue = (key: string, value: string) =>
    setForm((current) => ({ ...current, [key]: current[key] === value ? "" : value }));
  const ddxFlagCount = DDX_RED_FLAGS.filter((flag) => form[`ddxFlag_${flag.key}`] === "present").length;
  const visibleDdx = DDX_CONDITIONS.filter((condition) =>
    (ddxCategory === "all" || condition.category === ddxCategory)
    && (!ddxSymptom || condition.symptoms.includes(ddxSymptom)));
  const isDdxOpen = (code: string) => ddxExpanded[code] ?? form[`ddx_${code}`] === "suspected";
  const allDdxOpen = visibleDdx.length > 0 && visibleDdx.every((condition) => isDdxOpen(condition.code));
  const setMseFinding = (sectionKey: string, label: string, finding: MseFinding) =>
    setMseSelections((current) => {
      const findings = { ...(current[sectionKey] || {}) };
      if (findings[label] === finding) delete findings[label];
      else findings[label] = finding;
      return { ...current, [sectionKey]: findings };
    });

  const markRemainingAbsent = (section: MseSection) =>
    setMseSelections((current) => {
      const findings = { ...(current[section.key] || {}) };
      for (const option of section.options) findings[option.label] ??= "absent";
      return { ...current, [section.key]: findings };
    });

  const clearMseSection = (sectionKey: string) =>
    setMseSelections((current) => ({ ...current, [sectionKey]: {} }));

  const mseAssessedCount = (sectionKey: string) => Object.keys(mseSelections[sectionKey] || {}).length;

  const panss = useMemo(() => {
    const group = (code: "P" | "N" | "G") =>
      scaleProgress(PANSS_ITEMS.filter((item) => item.group === code), scores);
    return {
      positive: group("P"),
      negative: group("N"),
      general: group("G"),
      all: scaleProgress(PANSS_ITEMS, scores),
    };
  }, [scores]);

  const bprs = useMemo(() => scaleProgress(BPRS_ITEMS, bprsScores), [bprsScores]);

  const phq = useMemo(() => scaleProgress(PHQ_ITEMS, phqScores), [phqScores]);
  const phqTotal = phq.total;
  const phqAnswered = phq.answered;
  const phqSeverity =
    phqTotal <= 4 ? "최경도" :
    phqTotal <= 9 ? "경도" :
    phqTotal <= 14 ? "중등도" :
    phqTotal <= 19 ? "중고도" : "고도";
  const phqInterpretation = !phq.started ? "미시행" : phq.complete ? phqSeverity : "응답 진행 중";

  const hamd = useMemo(() => scaleProgress(HAMD_ITEMS, hamdScores), [hamdScores]);
  // Zimmerman et al. (2013) 권고 구간
  const hamdSeverity =
    hamd.total <= 7 ? "정상" :
    hamd.total <= 16 ? "경도 우울" :
    hamd.total <= 23 ? "중등도 우울" : "고도 우울";
  const hamdInterpretation = !hamd.started ? "미시행" : hamd.complete ? hamdSeverity : "평가 진행 중";
  const hamdSuicide = hamdScores.H3;

  const madrs = useMemo(() => scaleProgress(MADRS_ITEMS, madrsScores), [madrsScores]);
  // Snaith et al. (1986)·Müller et al. (2003)에서 널리 쓰는 구간
  const madrsSeverity =
    madrs.total <= 6 ? "정상" :
    madrs.total <= 19 ? "경도 우울" :
    madrs.total <= 34 ? "중등도 우울" : "고도 우울";
  const madrsInterpretation = !madrs.started ? "미시행" : madrs.complete ? madrsSeverity : "평가 진행 중";
  const madrsSuicide = madrsScores.M10;

  const ymrs = useMemo(() => scaleProgress(YMRS_ITEMS, ymrsScores), [ymrsScores]);
  const ymrsTotal = ymrs.total;
  const ymrsSeverity =
    ymrsTotal < 13 ? "기준 미만" :
    ymrsTotal <= 19 ? "최소 증상" :
    ymrsTotal <= 25 ? "경도 조증" :
    ymrsTotal <= 37 ? "중등도 조증" : "중증 조증";
  const ymrsInterpretation = !ymrs.started ? "미시행" : ymrs.complete ? ymrsSeverity : "평가 진행 중";

  const cssrsIdeationAnswered = CSSRS_IDEATION_ITEMS.some((item) => Boolean(form[item.key]));
  const highestCssrsIdeation = CSSRS_IDEATION_ITEMS.reduce(
    (highest, item) => form[item.key] === "예" ? Math.max(highest, item.level) : highest,
    0,
  );

  const scaleProgressById: Record<string, ScaleProgress> = { phq9: phq, hamd, madrs, ymrs, panss: panss.all, bprs };
  const isScaleOpen = (id: string) => scaleExpanded[id] ?? scaleProgressById[id].started;
  const toggleScale = (id: string) =>
    setScaleExpanded((current) => ({ ...current, [id]: !(current[id] ?? scaleProgressById[id].started) }));

  const sectionStatus = useMemo<Record<string, SectionStatus>>(() => {
    const filled = (key: string) => Boolean(form[key]?.trim());
    const patientRequired = ["name", "sex", "age"].filter(filled).length;
    const patientAny = ["name", "sex", "age", "patientId", "assessmentDate", "informant", "patientNote"].some(filled);
    const riskLevel = form.riskLevel;
    const riskStarted =
      Object.keys(form).some((key) => key.startsWith("cssrs") && filled(key))
      || RISK_FIELD_KEYS.some(filled);
    return {
      patient: patientAny && patientRequired === 0
        ? { state: "partial", badge: "0/3", description: "필수 3개 중 0개 작성" }
        : countStatus(patientRequired, 3),
      history: countStatus(HISTORY_FIELDS.filter(([key]) => filled(key)).length, HISTORY_FIELDS.length),
      mse: countStatus(
        MSE_SECTIONS.filter((section) =>
          Object.keys(mseSelections[section.key] || {}).length > 0 || filled(`mse_${section.key}`)).length,
        MSE_SECTIONS.length,
      ),
      phq9: countStatus(phq.answered, phq.count),
      hamd: countStatus(hamd.answered, hamd.count),
      madrs: countStatus(madrs.answered, madrs.count),
      risk: riskLevel
        ? {
          state: "done",
          badge: riskLevel,
          description: `종합 위험도 ${riskLevel}`,
          tone: riskLevel === "높음" || riskLevel === "임박" ? "alert" : undefined,
        }
        : riskStarted
          ? { state: "partial", badge: "작성 중", description: "종합 위험도 미선택" }
          : { state: "empty" },
      ymrs: countStatus(ymrs.answered, ymrs.count),
      panss: countStatus(panss.all.answered, panss.all.count),
      bprs: countStatus(bprs.answered, bprs.count),
      ddx: ((): SectionStatus => {
        const suspected = DDX_CONDITIONS.filter((c) => form[`ddx_${c.code}`] === "suspected").length;
        const flags = DDX_RED_FLAGS.filter((f) => form[`ddxFlag_${f.key}`] === "present").length;
        const excluded = DDX_CONDITIONS.filter((c) => form[`ddx_${c.code}`] === "excluded").length;
        if (suspected) return { state: "done", badge: `의심 ${suspected}`, description: `감별 질환 ${suspected}개 의심`, tone: "alert" };
        if (flags) return { state: "partial", badge: `소견 ${flags}`, description: `기질적 원인 시사 소견 ${flags}개`, tone: "alert" };
        if (excluded) return { state: "done", badge: "✓", description: `감별 질환 ${excluded}개 배제` };
        return Object.keys(form).some((key) => key.startsWith("ddx") && filled(key))
          ? { state: "partial", badge: "작성 중", description: "감별진단 작성 중" }
          : { state: "empty" };
      })(),
      scales: ((): SectionStatus => {
        const states = [phq, hamd, madrs, ymrs, panss.all, bprs];
        const started = states.filter((state) => state.answered > 0).length;
        const completed = states.filter((state) => state.complete).length;
        if (!started) return { state: "empty" };
        return completed === started
          ? { state: "done", badge: `✓ ${completed}`, description: `척도 ${completed}개 완료` }
          : { state: "partial", badge: `${completed}/${started}`, description: `작성한 척도 ${started}개 중 ${completed}개 완료` };
      })(),
      dsm: ((): SectionStatus => {
        const diagnosed = DSM_DISORDERS.filter((d) => form[markKey(d.code)] === "dx").length;
        if (diagnosed) return { state: "done", badge: `진단 ${diagnosed}`, description: `임상 진단 ${diagnosed}개 선택` };
        const met = rankDisorders(form).filter((r) => r.status === "met").length;
        if (met) return { state: "partial", badge: `충족 ${met}`, description: `기준 충족 진단 ${met}개` };
        const symptoms = DSM_SYMPTOMS.filter((sym) => form[`dsmSym_${sym.key}`] === "present").length;
        if (symptoms) return { state: "partial", badge: `증상 ${symptoms}`, description: `주호소 증상 ${symptoms}개 선택` };
        return Object.keys(form).some((key) => key.startsWith("dsm") && filled(key))
          ? { state: "partial", badge: "작성 중", description: "진단 보조 작성 중" }
          : { state: "empty" };
      })(),
      summary: countStatus(SUMMARY_FIELD_KEYS.filter(filled).length, SUMMARY_FIELD_KEYS.length),
    };
  }, [bprs, form, hamd, madrs, mseSelections, panss, phq, ymrs]);

  const summaryText = useMemo(() => {
    const value = (key: string) => form[key]?.trim();
    const withoutScaleNumber = (response: string) =>
      response.replace(/^\d+\s*[·;]\s*/, "");
    const makeSection = (title: string, lines: Array<string | undefined>) => {
      const visibleLines = lines.filter((line): line is string => Boolean(line));
      return visibleLines.length ? `[${title}]\n${visibleLines.join("\n")}` : "";
    };
    const sexAge = [
      value("sex"),
      value("age") ? `${value("age")}세` : undefined,
    ].filter(Boolean).join(", ");
    const mseLines = MSE_SECTIONS.map((section) => {
      const findings = mseSelections[section.key] || {};
      // 있음(+)을 먼저, 확인한 없음(-)을 뒤에 적고 미평가 항목은 뺍니다.
      const listed = (["present", "absent"] as const)
        .flatMap((finding) => section.options
          .filter((option) => findings[option.label] === finding)
          .map((option) => `${option.label} ${finding === "present" ? "(+)" : "(-)"}`))
        .join(", ");
      const description = value(`mse_${section.key}`);
      if (!listed && !description) return undefined;
      return `- ${section.title}: ${[listed, description].filter(Boolean).join(" / ")}`;
    });
    const cssrsIdeationResponses = CSSRS_IDEATION_ITEMS
      .filter((item) => value(item.key))
      .map((item) => `${item.title} ${value(item.key) === "예" ? "(+)" : "(-)"}`)
      .join(", ");
    const cssrsIntensityResponses = CSSRS_INTENSITY_ITEMS
      .filter((item) => value(item.key))
      .map((item) => {
        const selectedValue = value(item.key);
        const selectedOption = item.options.find((option) => option.value === selectedValue);
        const answer = selectedOption
          ? withoutScaleNumber(selectedOption.label)
          : selectedValue;
        return `${item.title} ${answer}`;
      })
      .join(", ");
    const cssrsBehaviorResponses = CSSRS_BEHAVIOR_ITEMS
      .filter((item) => value(item.key))
      .map((item) => {
        const count = item.countKey ? value(item.countKey) : undefined;
        const isPositive = value(item.key) === "예";
        const response = isPositive
          ? count ? `(+, ${count}회)` : "(+)"
          : "(-)";
        return `${item.title} ${response}`;
      })
      .join(", ");
    const sections = [
      makeSection("환자 정보", [
        value("name") ? `이름: ${value("name")}` : undefined,
        sexAge ? `성별/나이: ${sexAge}` : undefined,
        value("patientId") ? `환자번호: ${value("patientId")}` : undefined,
        value("informant") ? `정보제공자/신뢰도: ${value("informant")}` : undefined,
        value("patientNote") ? `참고사항: ${value("patientNote")}` : undefined,
      ]),
      value("chiefComplaint") ? `[주호소]\n${value("chiefComplaint")}` : "",
      value("presentIllness") ? `[현병력]\n${value("presentIllness")}` : "",
      value("pastHistory") ? `[과거력]\n${value("pastHistory")}` : "",
      value("familyHistory") ? `[가족력]\n${value("familyHistory")}` : "",
      value("substanceHistory") ? `[물질사용력]\n${value("substanceHistory")}` : "",
      makeSection("Mental Status Examination", mseLines),
      !phq.started ? "" :
        phq.complete
          ? `[PHQ-9]\n총점 ${phq.total}/27 (${phqSeverity})`
          : `[PHQ-9]\n미완료: ${phq.answered}/9문항 응답, 부분합 ${phq.total}점 (해석 보류)`,
      !hamd.started ? "" :
        `[HAM-D 17]\n${hamd.complete
          ? `총점 ${hamd.total}/52 (${hamdSeverity})`
          : `미완료: ${hamd.answered}/17문항 평가, 부분합 ${hamd.total}점 (해석 보류)`}${hamdSuicide !== undefined && hamdSuicide > 0 ? `\n- 3번 자살 문항 ${hamdSuicide}점` : ""}`,
      !madrs.started ? "" :
        `[MADRS]\n${madrs.complete
          ? `총점 ${madrs.total}/60 (${madrsSeverity})`
          : `미완료: ${madrs.answered}/10문항 평가, 부분합 ${madrs.total}점 (해석 보류)`}${madrsSuicide !== undefined && madrsSuicide > 0 ? `\n- 10번 자살 사고 문항 ${madrsSuicide}점` : ""}`,
      makeSection("위험도 평가", [
        cssrsIdeationResponses ? `- C-SSRS 자살사고: ${cssrsIdeationResponses}` : undefined,
        cssrsIdeationAnswered ? `- 자살사고 최고 심각도: ${highestCssrsIdeation}/5` : undefined,
        cssrsIntensityResponses ? `- 자살사고 강도: ${cssrsIntensityResponses}` : undefined,
        value("cssrsIdeationDescription") ? `- 가장 심각한 자살사고 설명: ${value("cssrsIdeationDescription")}` : undefined,
        cssrsBehaviorResponses ? `- C-SSRS 자살행동: ${cssrsBehaviorResponses}` : undefined,
        value("cssrsBehaviorDescription") ? `- 자살행동 세부 내용: ${value("cssrsBehaviorDescription")}` : undefined,
        value("cssrsLethalAttemptDate") ? `- 가장 치명적인 기도 날짜: ${value("cssrsLethalAttemptDate")}` : undefined,
        value("cssrsActualLethality") ? `- 실제적 치명성: ${withoutScaleNumber(value("cssrsActualLethality")!)}` : undefined,
        value("cssrsPotentialLethality") ? `- 잠재적 치명성: ${withoutScaleNumber(value("cssrsPotentialLethality")!)}` : undefined,
        value("suicideRisk") ? `- 자살위험 종합 소견: ${value("suicideRisk")}` : undefined,
        value("violenceRisk") ? `- 타해사고/위협: ${value("violenceRisk")}` : undefined,
        value("meansAccess") ? `- 자해·타해 수단 접근성: ${value("meansAccess")}` : undefined,
        value("protectiveFactors") ? `- 보호요인: ${value("protectiveFactors")}` : undefined,
        value("riskLevel") ? `- 종합 위험도: ${value("riskLevel")}` : undefined,
        value("safetyPlan") ? `- 즉시 시행한 안전조치: ${value("safetyPlan")}` : undefined,
      ]),
      !ymrs.started ? "" :
        ymrs.complete
          ? `[YMRS]\n총점 ${ymrs.total}/60 (${ymrsSeverity})`
          : `[YMRS]\n미완료: ${ymrs.answered}/11문항 평가, 부분합 ${ymrs.total}점 (해석 보류)`,
      !panss.all.started ? "" :
        panss.all.complete
          ? `[PANSS]\n양성척도 합 ${panss.positive.total}/49, 음성척도 합 ${panss.negative.total}/49, 일반정신병리 합 ${panss.general.total}/112, 총점 ${panss.all.total}/210`
          : `[PANSS]\n미완료: ${panss.all.answered}/30문항 평가 (부분합: 양성 ${panss.positive.total} [${panss.positive.answered}/7], 음성 ${panss.negative.total} [${panss.negative.answered}/7], 일반정신병리 ${panss.general.total} [${panss.general.answered}/16])`,
      !bprs.started ? "" :
        bprs.complete
          ? `[BPRS]\n총점 ${bprs.total}/126`
          : `[BPRS]\n미완료: ${bprs.answered}/18문항 평가, 부분합 ${bprs.total}점`,
      makeSection("감별진단 (의학적 원인)", (() => {
        const flagsBy = (finding: string) => DDX_RED_FLAGS
          .filter((flag) => value(`ddxFlag_${flag.key}`) === finding)
          .map((flag) => flag.label).join(", ");
        const conditionsBy = (status: string) => DDX_CONDITIONS
          .filter((condition) => value(`ddx_${condition.code}`) === status)
          .map((condition) => `${condition.name} (${condition.englishName})`).join(", ");
        const labs = DDX_WORKUP.filter((lab) => value(`ddxLab_${lab.key}`)).map((lab) => lab.label).join(", ");
        const present = flagsBy("present");
        const absent = flagsBy("absent");
        const suspected = conditionsBy("suspected");
        const excluded = conditionsBy("excluded");
        return [
          present ? `- 기질적 원인 시사 소견 (+): ${present}` : undefined,
          absent ? `- 확인한 소견 (-): ${absent}` : undefined,
          labs ? `- 시행한 선별검사: ${labs}` : undefined,
          suspected ? `- 의심 질환: ${suspected}` : undefined,
          excluded ? `- 배제 질환: ${excluded}` : undefined,
          value("ddxNote") ? `- 메모: ${value("ddxNote")}` : undefined,
        ];
      })()),
      makeSection("DSM-5-TR 진단 보조", dsmSummaryLines(form)),
      makeSection("임상 평가 및 계획", [
        value("impression") ? `진단적 인상: ${value("impression")}` : undefined,
        value("medicalWorkup") ? `의학적 감별/검사: ${value("medicalWorkup")}` : undefined,
        value("plan") ? `치료 및 처분 계획: ${value("plan")}` : undefined,
        value("clinician") ? `평가자: ${value("clinician")}` : undefined,
      ]),
    ].filter(Boolean);

    const header = [
      "[정신건강의학과 환자 평가]",
      value("assessmentDate") ? `평가일시: ${value("assessmentDate")}` : undefined,
    ].filter(Boolean).join("\n");

    return `${header}\n\n${sections.join("\n\n")}\n\n※ 본 기록은 임상 판단을 보조하기 위한 평가 요약이며, 최종 진단과 처분은 담당 의료진의 종합 판단에 따릅니다.`;
  }, [bprs, cssrsIdeationAnswered, form, hamd, hamdSeverity, hamdSuicide, highestCssrsIdeation, madrs, madrsSeverity, madrsSuicide, mseSelections, panss, phq, phqSeverity, ymrs, ymrsSeverity]);

  const copySummary = async () => {
    let succeeded = false;
    try {
      await navigator.clipboard.writeText(summaryText);
      succeeded = true;
    } catch {
      // 클립보드 API를 쓸 수 없는 환경(권한 거부, 비보안 연결 등)에서는 예전 방식으로 복사합니다.
      const textarea = document.createElement("textarea");
      textarea.value = summaryText;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        succeeded = document.execCommand("copy");
      } catch {
        succeeded = false;
      }
      textarea.remove();
    }
    setCopyState(succeeded ? "copied" : "failed");
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), succeeded ? 2200 : 4000);
  };
  const copyLabel =
    copyState === "copied" ? "복사 완료 ✓" :
    copyState === "failed" ? "복사 실패 · 다시 시도" : "요약 복사";

  const exportSummary = async () => {
    const todayParts = new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const todayPart = (type: "year" | "month" | "day") =>
      todayParts.find((part) => part.type === type)?.value || "";
    const assessmentDate = (
      form.assessmentDate?.trim().slice(0, 10)
      || `${todayPart("year")}-${todayPart("month")}-${todayPart("day")}`
    ).replaceAll("-", "");
    const patientId = form.patientId?.trim() || "환자번호미기재";
    const name = form.name?.trim() || "이름미기재";
    const sex = form.sex === "남성" ? "M" : form.sex === "여성" ? "F" : "U";
    const age = form.age?.trim() || "NA";
    const filename = `${assessmentDate} ${patientId} ${name} ${sex}${age}`
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .concat(".txt");
    const file = new File(["\uFEFF", summaryText], filename, {
      type: "text/plain;charset=utf-8",
    });

    const saveFilePicker = (
      window as Window & {
        showSaveFilePicker?: (options: {
          suggestedName: string;
          types: Array<{
            description: string;
            accept: Record<string, string[]>;
          }>;
        }) => Promise<{
          createWritable: () => Promise<{
            write: (data: Blob) => Promise<void>;
            close: () => Promise<void>;
          }>;
        }>;
      }
    ).showSaveFilePicker;

    if (saveFilePicker) {
      try {
        const fileHandle = await saveFilePicker({
          suggestedName: filename,
          types: [
            {
              description: "텍스트 문서",
              accept: { "text/plain": [".txt"] },
            },
          ],
        });
        const writable = await fileHandle.createWritable();
        await writable.write(file);
        await writable.close();
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    if (
      typeof navigator.share === "function"
      && typeof navigator.canShare === "function"
      && navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          files: [file],
          title: filename,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const downloadUrl = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
  };

  const dismissUndo = () => {
    window.clearTimeout(undoTimer.current);
    setUndoDraft(null);
  };

  const undoReset = () => {
    if (!undoDraft) return;
    applyDraft(undoDraft);
    dismissUndo();
  };

  const resetAssessment = () => {
    if (!hasContent) return;
    setUndoDraft(draft);
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndoDraft(null), UNDO_TIMEOUT_MS);
    setDraftRestored(false);

    setForm({});
    setMseSelections({});
    setPhqScores(emptyScores(PHQ_ITEMS));
    setYmrsScores(emptyScores(YMRS_ITEMS));
    setHamdScores(emptyScores(HAMD_ITEMS));
    setMadrsScores(emptyScores(MADRS_ITEMS));
    setScores(emptyScores(PANSS_ITEMS));
    setBprsScores(emptyScores(BPRS_ITEMS));
    setActiveMseSection(MSE_SECTIONS[0].key);
    setActiveYmrsItem(YMRS_ITEMS[0].code);
    setActiveHamdItem(HAMD_ITEMS[0].code);
    setActiveMadrsItem(MADRS_ITEMS[0].code);
    setActiveGroup("P");
    setDdxCategory("all");
    setDdxSymptom(null);
    setDdxExpanded({});
    setScaleExpanded({});
    setCopyState("idle");
    window.requestAnimationFrame(() =>
      window.scrollTo({ top: 0, behavior: "smooth" }),
    );
  };

  // 이름 아래에 "M / 77"처럼 성별·나이를 보여 줍니다. 입력된 것만 씁니다.
  const patientName = form.name?.trim() ?? "";
  const patientDetail = [
    form.sex ? SEX_SHORT[form.sex] ?? form.sex : undefined,
    form.age?.trim() || undefined,
  ].filter(Boolean).join(" / ");
  const patientSummary = [patientName, patientDetail].filter(Boolean).join(" · ");

  const jumpTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openMseSection = (sectionKey: string) => {
    setActiveMseSection(sectionKey);
    jumpTo("mse");
  };
  const renderMseLinks = (code: string) => (
    <MseLinks code={code} selections={mseSelections} onOpen={openMseSection} />
  );

  const activeMse = MSE_SECTIONS.find((section) => section.key === activeMseSection)
    || MSE_SECTIONS[0];

  return (
    <main className={patientSummary ? "has-patient" : undefined}>
      <header className="topbar">
        <div className="brand">
          <Image className="brand-emblem" src={`${assetBasePath}/jnuh-emblem.png`} alt="제주대학교병원 엠블럼" width={46} height={46} unoptimized priority />
          <div>
            <strong>JNUH PSY</strong>
            <span>정신건강의학과 환자평가도구</span>
          </div>
        </div>
        <div className="top-actions">
          <div className="privacy" title="입력 내용은 서버로 전송되지 않으며, 이 브라우저 탭에만 임시 보관되고 탭을 닫으면 삭제됩니다.">
            <span /> {hasContent ? "이 탭에만 임시 저장 중 · 서버 전송 없음" : "입력 내용은 서버에 저장되지 않습니다"}
          </div>
          <ThemeToggle />
          <button type="button" className="reset-button compact" onClick={resetAssessment}>내용 초기화</button>
        </div>
      </header>

      <nav className="mobile-section-nav" aria-label="평가 항목 바로가기">
        <div ref={mobileNavRef}>
          {sections.map(([id, label], index) => (
            <button
              type="button"
              key={id}
              data-section={id}
              className={topLevelOf(activeSection) === id ? "active" : ""}
              aria-current={topLevelOf(activeSection) === id ? "location" : undefined}
              onClick={() => jumpTo(id)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              {label}
              <NavBadge status={sectionStatus[id]} />
            </button>
          ))}
        </div>
        {patientSummary && (
          <button type="button" className="patient-pin mobile" onClick={() => jumpTo("patient")} aria-label={`환자 정보: ${patientSummary}. 환자 정보로 이동`}>
            <span>환자</span><b>{patientSummary}</b>
          </button>
        )}
      </nav>

      <section className="crisis-strip" aria-label="24시간 상담전화">
        <div className="crisis-strip-inner">
          <b>24시간 상담전화</b>
          <a className="crisis-call mental" href="tel:15770199" aria-label="정신건강위기 상담전화 1577-0199로 전화하기">
            <span>정신건강위기</span><strong>1577-0199</strong>
          </a>
          <a className="crisis-call suicide" href="tel:109" aria-label="자살예방 상담전화 109로 전화하기">
            <span>자살예방</span><strong>109</strong>
          </a>
          <a className="crisis-call bereaved" href="tel:01027600199" aria-label="제주 자살유족 원스톱서비스 010-2760-0199로 전화하기">
            <span>자살유족 원스톱 · 제주</span><strong>010-2760-0199</strong>
          </a>
        </div>
      </section>

      <div className="page-shell">
        <aside className="side-nav" aria-label="평가 항목">
          <strong className="side-nav-title">평가 항목</strong>
          <button
            type="button"
            className={`patient-card ${patientSummary ? "" : "empty"}`}
            onClick={() => jumpTo("patient")}
            aria-label={patientSummary ? `대상자: ${patientSummary}. 환자 정보로 이동` : "대상자 정보 미입력. 환자 정보로 이동"}
          >
            {patientSummary ? (
              <>
                {patientName && <b>{patientName}</b>}
                {patientDetail && <span>{patientDetail}</span>}
              </>
            ) : (
              <span>대상자 정보 미입력</span>
            )}
          </button>
          <nav>
            {sections.map(([id, label], index) => (
              <div className="side-nav-group" key={id}>
                <button
                  type="button"
                  className={`${activeSection === id ? "active" : ""} ${topLevelOf(activeSection) === id && activeSection !== id ? "parent-active" : ""}`}
                  aria-current={activeSection === id ? "location" : undefined}
                  aria-expanded={id === "scales" ? scalesNavOpen : undefined}
                  aria-controls={id === "scales" ? "side-nav-scales" : undefined}
                  onClick={() => {
                    if (id === "scales") {
                      // 펼칠 때만 평가척도로 이동하고, 접을 때는 현재 위치를 유지합니다.
                      const opening = !scalesNavOpen;
                      setScalesNavOpen(opening);
                      if (opening) jumpTo(id);
                      return;
                    }
                    jumpTo(id);
                  }}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>{label}
                  <NavBadge status={sectionStatus[id]} />
                  {id === "scales" && <i className={`side-nav-chevron ${scalesNavOpen ? "open" : ""}`} aria-hidden="true" />}
                </button>
                {id === "scales" && scalesNavOpen && (
                  <div className="side-nav-sub" id="side-nav-scales">
                    {SCALE_SUBSECTIONS.map(([subId, subLabel]) => (
                      <button
                        type="button"
                        key={subId}
                        className={activeSection === subId ? "active" : ""}
                        aria-current={activeSection === subId ? "location" : undefined}
                        onClick={() => jumpTo(subId)}
                      >
                        {subLabel}
                        <NavBadge status={sectionStatus[subId]} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="side-nav-actions">
            <button
              type="button"
              className={`quick-copy ${copyState}`}
              onClick={copySummary}
              disabled={!hasContent}
              aria-live="polite"
            >
              {copyLabel}
            </button>
            <button type="button" className="quick-view" onClick={() => jumpTo("summary")}>요약 보기</button>
          </div>
        </aside>

        <div className="content">
          <Section id="patient" number="01" title="환자 정보" description="환자 식별 정보와 평가 시점을 기록합니다.">
            <div className="field-grid patient-grid">
              <Field label="이름" required>
                <input value={form.name || ""} onChange={(e) => setField("name", e.target.value)} placeholder="환자 이름" autoComplete="off" />
              </Field>
              <Field label="성별" required>
                <select value={form.sex || ""} onChange={(e) => setField("sex", e.target.value)}>
                  <option value="">선택</option><option>남성</option><option>여성</option><option>기타/미상</option>
                </select>
              </Field>
              <Field label="나이" required>
                <div className="unit-input"><input type="number" min="0" max="130" value={form.age || ""} onChange={(e) => setField("age", e.target.value)} placeholder="0" /><span>세</span></div>
              </Field>
              <Field label="환자번호">
                <input value={form.patientId || ""} onChange={(e) => setField("patientId", e.target.value)} placeholder="선택 입력" />
              </Field>
              <div className="patient-meta-row">
                <Field label="평가일시">
                  <input type="datetime-local" value={form.assessmentDate || ""} onChange={(e) => setField("assessmentDate", e.target.value)} />
                </Field>
                <Field label="정보제공자 / 신뢰도">
                  <input value={form.informant || ""} onChange={(e) => setField("informant", e.target.value)} placeholder="예: 본인·보호자 / 중간" />
                </Field>
              </div>
              <Field label="참고사항">
                <textarea rows={3} value={form.patientNote || ""} onChange={(e) => setField("patientNote", e.target.value)} placeholder="재발 여부, 의뢰 사유, 보호자 연락 상황 등 참고할 내용을 입력" />
              </Field>
            </div>
          </Section>

          <Section id="risk" number="02" title="응급 위험도 평가" description="현재의 자·타해 위험과 즉시 필요한 안전조치를 확인합니다." urgent>
            <div className="risk-alert"><span>!</span><p><b>위험이 임박한 경우</b> 평가 입력을 중단하고 기관의 응급 안전 프로토콜을 즉시 시행하세요.</p></div>
            <div className="cssrs-panel">
              <div className="cssrs-heading">
                <div>
                  <span>C-SSRS · SINCE LAST VISIT</span>
                  <h3>구조화 자살위험 평가</h3>
                  <p>마지막 방문 이후의 자살사고와 행동을 단계적으로 확인합니다.</p>
                </div>
                <div className={`cssrs-level ${highestCssrsIdeation >= 4 ? "high" : ""}`}>
                  <span>사고 최고 심각도</span>
                  <strong>{cssrsIdeationAnswered ? highestCssrsIdeation : "—"}</strong>
                  <small>/ 5</small>
                </div>
              </div>

              <div className="cssrs-note">
                <b>면담 순서</b>
                <span>1·2번을 먼저 확인하고, 2번이 ‘예’이면 3–5번을 이어서 평가합니다. 이 기록 도구는 정식 교육과 임상 판단을 대체하지 않습니다.</span>
              </div>

              <div className="cssrs-subsection">
                <div className="cssrs-subheading">
                  <div><span>01</span><h4>자살사고 심각도</h4></div>
                  <p>각 문항을 예/아니오로 평가하고, ‘예’인 항목 중 가장 높은 단계를 확인합니다.</p>
                </div>
                <div className="cssrs-list">
                  {CSSRS_IDEATION_ITEMS.map((item) => (
                    <div className="cssrs-item" key={item.key}>
                      <span className="cssrs-number">{item.level}</span>
                      <div className="cssrs-copy">
                        <b>{item.title}</b>
                        <p>{item.question}</p>
                        <small>{item.definition}</small>
                      </div>
                      <BinaryChoice value={form[item.key] || ""} onChange={(choice) => setField(item.key, choice)} label={`${item.level}. ${item.title}`} />
                    </div>
                  ))}
                </div>
                <Field label="가장 심각한 자살사고 설명">
                  <textarea
                    rows={3}
                    value={form.cssrsIdeationDescription || ""}
                    onChange={(e) => setField("cssrsIdeationDescription", e.target.value)}
                    placeholder="방법, 대상 시점, 상황, 환자의 표현과 평가자의 판단을 구체적으로 기록"
                  />
                </Field>
              </div>

              <div className="cssrs-subsection">
                <div className="cssrs-subheading">
                  <div><span>02</span><h4>자살사고 강도</h4></div>
                  <p>가장 심각했던 자살사고를 기준으로 평가합니다. 숫자가 높을수록 대체로 위험한 양상을 의미합니다.</p>
                </div>
                <div className="cssrs-intensity-grid">
                  {CSSRS_INTENSITY_ITEMS.map((item) => (
                    <label className="cssrs-scale-field" key={item.key}>
                      <span>{item.title}</span>
                      <small>{item.question}</small>
                      <select value={form[item.key] || ""} onChange={(e) => setField(item.key, e.target.value)}>
                        <option value="">미평가</option>
                        {item.options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
              </div>

              <div className="cssrs-subsection">
                <div className="cssrs-subheading">
                  <div><span>03</span><h4>자살행동</h4></div>
                  <p>서로 다른 유형이 함께 존재할 수 있으므로 모든 항목을 각각 확인합니다.</p>
                </div>
                <div className="cssrs-list behavior">
                  {CSSRS_BEHAVIOR_ITEMS.map((item) => (
                    <div className="cssrs-item" key={item.key}>
                      <div className="cssrs-copy">
                        <b>{item.title}</b>
                        <small>{item.definition}</small>
                      </div>
                      {item.countKey && form[item.key] === "예" && (
                        <label className="cssrs-count">
                          <span>횟수</span>
                          <input
                            type="number"
                            min="0"
                            value={form[item.countKey] || ""}
                            onChange={(e) => setField(item.countKey!, e.target.value)}
                            aria-label={`${item.title} 횟수`}
                          />
                        </label>
                      )}
                      <BinaryChoice
                        value={form[item.key] || ""}
                        onChange={(choice) => {
                          setField(item.key, choice);
                          if (item.countKey && choice !== "예") setField(item.countKey, "");
                        }}
                        label={item.title}
                      />
                    </div>
                  ))}
                </div>
                <Field label="자살행동 세부 내용">
                  <textarea
                    rows={4}
                    value={form.cssrsBehaviorDescription || ""}
                    onChange={(e) => setField("cssrsBehaviorDescription", e.target.value)}
                    placeholder="일시, 방법, 의도, 중단 경위, 구조 과정, 의학적 손상과 비자살적 자해 여부를 기록"
                  />
                </Field>
                <div className="cssrs-lethality-grid">
                  <Field label="가장 치명적인 기도 날짜">
                    <input type="date" value={form.cssrsLethalAttemptDate || ""} onChange={(e) => setField("cssrsLethalAttemptDate", e.target.value)} />
                  </Field>
                  <Field label="실제적 치명성 / 의학적 손상">
                    <select value={form.cssrsActualLethality || ""} onChange={(e) => setField("cssrsActualLethality", e.target.value)}>
                      <option value="">미평가</option>
                      <option value="0 · 손상 없음 또는 매우 경미">0 · 손상 없음 또는 매우 경미</option>
                      <option value="1 · 경미한 신체 손상">1 · 경미한 신체 손상</option>
                      <option value="2 · 의학적 처치가 필요한 중등도 손상">2 · 의학적 처치가 필요한 중등도 손상</option>
                      <option value="3 · 입원이 필요한 중고도 손상">3 · 입원이 필요한 중고도 손상</option>
                      <option value="4 · 집중치료가 필요한 심각한 손상">4 · 집중치료가 필요한 심각한 손상</option>
                      <option value="5 · 사망">5 · 사망</option>
                    </select>
                  </Field>
                  <Field label="잠재적 치명성 (실제적 치명성 0인 경우)">
                    <select value={form.cssrsPotentialLethality || ""} onChange={(e) => setField("cssrsPotentialLethality", e.target.value)}>
                      <option value="">미평가</option>
                      <option value="0 · 상해 가능성이 거의 없음">0 · 상해 가능성이 거의 없음</option>
                      <option value="1 · 상해 가능성은 높으나 사망 가능성은 낮음">1 · 상해 가능성은 높으나 사망 가능성은 낮음</option>
                      <option value="2 · 의학적 치료에도 사망 가능성이 높음">2 · 의학적 치료에도 사망 가능성이 높음</option>
                    </select>
                  </Field>
                </div>
              </div>
            </div>
            <div className="mse-grid">
              <Field label="자살위험 종합 소견"><textarea rows={3} value={form.suicideRisk || ""} onChange={(e) => setField("suicideRisk", e.target.value)} placeholder="C-SSRS 결과와 현재 상태를 종합한 임상 판단" /></Field>
              <Field label="타해사고 / 위협"><textarea rows={3} value={form.violenceRisk || ""} onChange={(e) => setField("violenceRisk", e.target.value)} placeholder="대상, 계획, 의도, 최근 폭력·흥분" /></Field>
              <Field label="수단 접근성"><textarea rows={3} value={form.meansAccess || ""} onChange={(e) => setField("meansAccess", e.target.value)} placeholder="약물, 무기 등 치명적 수단의 접근 가능성" /></Field>
              <Field label="보호요인"><textarea rows={3} value={form.protectiveFactors || ""} onChange={(e) => setField("protectiveFactors", e.target.value)} placeholder="보호자, 치료 동기, 지지체계, 책임감" /></Field>
            </div>
            <div className="risk-footer">
              <Field label="종합 위험도">
                <div className="segmented">
                  {["낮음", "중간", "높음", "임박"].map((level) => (
                    <button type="button" key={level} className={form.riskLevel === level ? "selected" : ""} onClick={() => setField("riskLevel", level)}>{level}</button>
                  ))}
                </div>
              </Field>
              <Field label="즉시 시행한 안전조치"><textarea rows={2} value={form.safetyPlan || ""} onChange={(e) => setField("safetyPlan", e.target.value)} placeholder="관찰 수준, 보호자 동반, 수단 제한, 입원 등" /></Field>
            </div>
          </Section>

          <Section id="history" number="03" title="병력" description="현재 문제의 시간적 흐름과 관련 배경을 구체적으로 기록합니다.">
            <div className="stack">
              {HISTORY_FIELDS.map(([key, label, placeholder, rows]) => (
                <Field key={key} label={label}>
                  <textarea rows={rows} value={form[key] || ""} onChange={(e) => setField(key, e.target.value)} placeholder={placeholder} />
                </Field>
              ))}
            </div>
          </Section>

          <Section id="mse" number="04" title="Mental Status Examination" description="면담 중 관찰한 소견을 선택하고, 필요한 내용을 추가로 기술합니다.">
            <div className={`mse-learning-bar ${mseLearning ? "on" : ""}`}>
              <div>
                <b>학습 모드</b>
                <span>영역별 핵심 개념, 소견별 정의·감별·면담 질문, 헷갈리는 소견 비교 카드를 보여 줍니다.</span>
              </div>
              <button type="button" role="switch" aria-checked={mseLearning} onClick={() => setMseLearning((on) => !on)}>
                <i aria-hidden="true" />{mseLearning ? "켜짐" : "꺼짐"}
              </button>
            </div>
            <div className="mse-tabs" role="tablist" aria-label="정신상태검사 세부 항목">
              {MSE_SECTIONS.map((section) => (
                <button
                  type="button"
                  role="tab"
                  key={section.key}
                  className={activeMseSection === section.key ? "active" : ""}
                  aria-selected={activeMseSection === section.key}
                  aria-controls={`mse-panel-${section.key}`}
                  onClick={() => setActiveMseSection(section.key)}
                >
                  {section.tabTitle || section.title}
                  {(mseAssessedCount(section.key) > 0 || form[`mse_${section.key}`]) && (
                    <span aria-label="기록됨">✓</span>
                  )}
                </button>
              ))}
            </div>
            <article
              className="mse-card mse-tab-panel"
              id={`mse-panel-${activeMse.key}`}
              role="tabpanel"
            >
              <div className="mse-card-heading">
                <div>
                  <h3>{activeMse.title}</h3>
                  {activeMse.subtitle && <span>{activeMse.subtitle}</span>}
                </div>
                <p>{activeMse.definition}</p>
              </div>
              {mseLearning && MSE_CONCEPTS[activeMse.key] && (
                <aside className="mse-concept" aria-label={`${MSE_CONCEPTS[activeMse.key].title} 개념`}>
                  <h4>
                    <span>개념</span>
                    {MSE_CONCEPTS[activeMse.key].title}
                    <i lang="en">{MSE_CONCEPTS[activeMse.key].titleEn}</i>
                  </h4>
                  <ul>
                    {MSE_CONCEPTS[activeMse.key].points.map((point) => <li key={point}>{point}</li>)}
                  </ul>
                  <p className="mse-source">참고: {MSE_CONCEPTS[activeMse.key].source} · 『마음의 증상과 징후』 내용을 교육용으로 요약</p>
                </aside>
              )}
              {mseLearning && MSE_COMPARES.filter((compare) => compare.section === activeMse.key).map((compare) => (
                <details className="mse-compare" key={compare.key}>
                  <summary>
                    <span>비교 <i lang="en">Compare</i></span>
                    <b>{compare.title}<i lang="en">{compare.titleEn}</i></b>
                    <small>{compare.question}</small>
                  </summary>
                  <div className="mse-compare-table" role="table" aria-label={compare.title}>
                    <div role="row" className="mse-compare-head">
                      <span role="columnheader">소견 <i lang="en">Term</i></span>
                      <span role="columnheader">핵심 <i lang="en">Core feature</i></span>
                      <span role="columnheader">구별 단서 <i lang="en">Clue</i></span>
                    </div>
                    {compare.rows.map((row) => (
                      <div role="row" key={row.term}>
                        <b role="rowheader">
                          {row.term}{!row.label && <em>선택지 외</em>}
                          <i lang="en">{row.en}</i>
                        </b>
                        <span role="cell">{row.core}</span>
                        <span role="cell">{row.clue}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mse-source">참고: {compare.source} · 『마음의 증상과 징후』 내용을 교육용으로 요약</p>
                </details>
              ))}
              <div className="mse-toolbar">
                <span>
                  {mseAssessedCount(activeMse.key)}/{activeMse.options.length} 평가 · 누르지 않은 항목은 미평가로 요약에서 빠집니다
                </span>
                <div>
                  <button
                    type="button"
                    onClick={() => markRemainingAbsent(activeMse)}
                    disabled={mseAssessedCount(activeMse.key) === activeMse.options.length}
                  >
                    나머지 모두 없음(−)
                  </button>
                  <button
                    type="button"
                    onClick={() => clearMseSection(activeMse.key)}
                    disabled={mseAssessedCount(activeMse.key) === 0}
                  >
                    이 영역 지우기
                  </button>
                </div>
              </div>
              <div className="mse-options">
                {activeMse.options.map((option) => {
                  const finding = mseSelections[activeMse.key]?.[option.label];
                  const note = mseLearning ? MSE_NOTES[option.label] : undefined;
                  const noteKey = `${activeMse.key}:${option.label}`;
                  const noteOpen = Boolean(note && openMseNotes[noteKey]);
                  const noteId = `mse-note-${activeMse.key}-${option.label.replace(/[^A-Za-z0-9]+/g, "-")}`;
                  return (
                    <div className={`mse-option ${finding ?? ""} ${noteOpen ? "note-open" : ""}`} key={option.label}>
                      <div className="mse-option-text">
                        <b>{option.label}</b>
                        <small>{option.definition}</small>
                        <span className="mse-example"><em>예</em>{option.example}</span>
                        {note && (
                          <button
                            type="button"
                            className="mse-note-toggle"
                            aria-expanded={noteOpen}
                            aria-controls={noteId}
                            onClick={() => setOpenMseNotes((current) => ({ ...current, [noteKey]: !noteOpen }))}
                          >
                            {noteOpen ? "학습 노트 닫기" : "학습 노트"}
                          </button>
                        )}
                      </div>
                      <div className="mse-finding" role="group" aria-label={`${option.label} 소견`}>
                        <button
                          type="button"
                          className="present"
                          aria-pressed={finding === "present"}
                          onClick={() => setMseFinding(activeMse.key, option.label, "present")}
                        >
                          + 있음
                        </button>
                        <button
                          type="button"
                          className="absent"
                          aria-pressed={finding === "absent"}
                          onClick={() => setMseFinding(activeMse.key, option.label, "absent")}
                        >
                          − 없음
                        </button>
                      </div>
                      {note && noteOpen && (
                        <dl className="mse-note" id={noteId}>
                          <div><dt>정의<i lang="en">Definition</i></dt><dd>{note.definition}</dd></div>
                          <div><dt>감별<i lang="en">Differential</i></dt><dd>{note.distinguish}</dd></div>
                          <div><dt>면담<i lang="en">Interview</i></dt><dd>{note.probe}</dd></div>
                          <div><dt>임상<i lang="en">Clinical context</i></dt><dd>{note.seenIn}</dd></div>
                          <p className="mse-source">
                            참고: {note.source}
                            {note.source.startsWith("Sims") ? " · 『마음의 증상과 징후』 내용을 교육용으로 요약" : " · 교육용 요약"}
                          </p>
                        </dl>
                      )}
                    </div>
                  );
                })}
              </div>
              <Field label="Additional description">
                <textarea
                  rows={2}
                  value={form[`mse_${activeMse.key}`] || ""}
                  onChange={(e) => setField(`mse_${activeMse.key}`, e.target.value)}
                  placeholder="선택 항목을 보완할 관찰 내용 또는 환자 진술"
                />
              </Field>
            </article>
          </Section>

          <Section id="scales" number="05" title="평가척도" description="우울·조증·정신증 증상의 심각도를 표준화 척도로 평가합니다. 필요한 척도만 펼쳐서 작성하세요.">
            <ScaleJumpBar statuses={sectionStatus} onJump={jumpTo} />
            <SubSection id="phq9" number="05-1" title="PHQ-9 · 우울척도" description="지난 2주 동안 각 증상이 얼마나 자주 있었는지 한 항목씩 선택합니다.">
              <ScaleToggle
                expanded={isScaleOpen("phq9")}
                onToggle={() => toggleScale("phq9")}
                label="PHQ-9 평가"
                summary={scaleSummary(phq, phqSeverity)}
              />
              {isScaleOpen("phq9") && (
                <div className="collapsible-scale-content">
                  <div className="scale-overview phq-overview">
                    <div className="scale-total">
                      <span>PHQ-9 총점</span>
                      <strong>{phqTotal}</strong>
                      <small>/ 27</small>
                    </div>
                    <div className="scale-result">
                      <span>현재 해석</span>
                      <strong>{phqInterpretation}</strong>
                      <small>{phqAnswered}/9문항 응답 · {phq.complete ? "점수가 높을수록 우울 증상이 심함" : "9문항 모두 응답해야 해석됩니다"}</small>
                    </div>
                    <div className="scale-cutoffs">
                      <b>절단점 참고</b>
                      <span>원척도 10점 · 주요우울증 선별</span>
                      <span>한국어판 9점</span>
                    </div>
                  </div>
                  <div className="severity-legend" aria-label="PHQ-9 결과 해석 기준">
                    <b>결과 해석</b>
                    <span className={phq.complete && phqTotal <= 4 ? "active" : ""}>0–4 최경도</span>
                    <span className={phq.complete && phqTotal >= 5 && phqTotal <= 9 ? "active" : ""}>5–9 경도</span>
                    <span className={phq.complete && phqTotal >= 10 && phqTotal <= 14 ? "active" : ""}>10–14 중등도</span>
                    <span className={phq.complete && phqTotal >= 15 && phqTotal <= 19 ? "active" : ""}>15–19 중고도</span>
                    <span className={phq.complete && phqTotal >= 20 ? "active" : ""}>20–27 고도</span>
                  </div>
                  <KeyboardHint keys="0–3" moveKeys="↑ ↓" />
                  <div className="phq-list" data-score-list>
                    {PHQ_ITEMS.map((item, index) => (
                      <div className={`phq-row ${item.code === "PHQ9" ? "safety-item" : ""}`} key={item.code}>
                        <span className="scale-item-number">{index + 1}</span>
                        <div className="phq-question">
                          <b>{item.question}</b>
                          {item.code === "PHQ9" && <small>양성 응답 시 응급 위험도 평가에서 자살사고와 안전계획을 이어서 확인하세요.</small>}
                        </div>
                        <div
                          className="phq-options"
                          role="radiogroup"
                          aria-label={`${index + 1}번 문항`}
                          data-score-group
                          onKeyDown={(event) =>
                            handleScoreListKey(event, PHQ_SCORES, phqScores[item.code], (score) =>
                              setPhqScores(toggleScore(item.code, score)),
                            )
                          }
                        >
                          {PHQ_OPTIONS.map((option) => {
                            const selected = phqScores[item.code] === option.score;
                            return (
                              <button
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                className={selected ? "selected" : ""}
                                key={option.score}
                                onClick={() => setPhqScores(toggleScore(item.code, option.score))}
                              >
                                <span className="checkbox-mark">{selected ? "✓" : ""}</span>
                                <span><b>{option.score}</b><small>{option.label}</small></span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="scale-note">PHQ-9은 선별 및 증상 심각도 참고 도구입니다. 절단점만으로 진단하지 말고 면담과 임상 판단을 함께 적용하세요.</p>
                </div>
              )}
            </SubSection>

            <SubSection id="hamd" number="05-2" title="HAM-D · 해밀턴 우울척도" description="지난 한 주의 증상을 면담과 관찰로 평가하는 임상가 평정 척도입니다. 17문항 판으로 채점합니다.">
              {hamdSuicide !== undefined && hamdSuicide > 0 && (
                <div className="scale-alert" role="alert">
                  <span>!</span>
                  <p><b>자살 문항 {hamdSuicide}점</b> 응급 위험도 평가에서 C-SSRS와 안전조치를 이어서 확인하세요.</p>
                  <button type="button" onClick={() => jumpTo("risk")}>위험도 평가로 이동</button>
                </div>
              )}
              <ScaleToggle
                expanded={isScaleOpen("hamd")}
                onToggle={() => toggleScale("hamd")}
                label="HAM-D 평가"
                summary={scaleSummary(hamd, hamdSeverity)}
              />
              {isScaleOpen("hamd") && (
                <div className="collapsible-scale-content">
                  <div className="scale-overview">
                    <div className="scale-total">
                      <span>HAM-D 총점</span>
                      <strong>{hamd.total}</strong>
                      <small>/ 52</small>
                    </div>
                    <div className="scale-result">
                      <span>현재 해석</span>
                      <strong>{hamdInterpretation}</strong>
                      <small>{hamd.answered}/17문항 평가 · {hamd.complete ? "점수가 높을수록 우울 증상이 심함" : "17문항 모두 평가해야 해석됩니다"}</small>
                    </div>
                    <div className="scale-cutoffs">
                      <b>평가 원칙</b>
                      <span>지난 한 주를 기준으로 평가</span>
                      <span>8·9번(지체·초조)은 면담 중 관찰로 평가</span>
                    </div>
                  </div>
                  <div className="severity-legend" aria-label="HAM-D 결과 해석 기준">
                    <b>결과 해석</b>
                    <span className={hamd.complete && hamd.total <= 7 ? "active" : ""}>0–7 정상</span>
                    <span className={hamd.complete && hamd.total >= 8 && hamd.total <= 16 ? "active" : ""}>8–16 경도</span>
                    <span className={hamd.complete && hamd.total >= 17 && hamd.total <= 23 ? "active" : ""}>17–23 중등도</span>
                    <span className={hamd.complete && hamd.total >= 24 ? "active" : ""}>24–52 고도</span>
                  </div>
                  <AnchoredScale
                    scaleName="HAM-D"
                    idPrefix="hamd"
                    items={HAMD_ITEMS}
                    scores={hamdScores}
                    activeCode={activeHamdItem}
                    onActiveChange={setActiveHamdItem}
                    onScore={(code, score) => setHamdScores(toggleScore(code, score))}
                    renderExtra={renderMseLinks}
                  />
                  <p className="scale-note">HAM-D는 교육받은 임상가가 면담과 관찰을 바탕으로 시행합니다. 해석 구간(Zimmerman et al., 2013)은 참고용이며 진단을 대신하지 않습니다. 문항 설명은 원척도를 요약 번역한 것이므로 기관에서 쓰는 공식 한국어판 지침을 우선하세요.</p>
                </div>
              )}
            </SubSection>

            <SubSection id="madrs" number="05-3" title="MADRS · 몽고메리-오스버그 우울척도" description="지난 한 주의 우울 증상을 면담과 관찰로 평가하는 10문항 임상가 평정 척도입니다. 문항마다 0–6점으로 채점합니다.">
              {madrsSuicide !== undefined && madrsSuicide >= 2 && (
                <div className="scale-alert" role="alert">
                  <span>!</span>
                  <p><b>자살 사고 문항 {madrsSuicide}점</b> 응급 위험도 평가에서 C-SSRS와 안전조치를 이어서 확인하세요.</p>
                  <button type="button" onClick={() => jumpTo("risk")}>위험도 평가로 이동</button>
                </div>
              )}
              <ScaleToggle
                expanded={isScaleOpen("madrs")}
                onToggle={() => toggleScale("madrs")}
                label="MADRS 평가"
                summary={scaleSummary(madrs, madrsSeverity)}
              />
              {isScaleOpen("madrs") && (
                <div className="collapsible-scale-content">
                  <div className="scale-overview">
                    <div className="scale-total">
                      <span>MADRS 총점</span>
                      <strong>{madrs.total}</strong>
                      <small>/ 60</small>
                    </div>
                    <div className="scale-result">
                      <span>현재 해석</span>
                      <strong>{madrsInterpretation}</strong>
                      <small>{madrs.answered}/10문항 평가 · {madrs.complete ? "점수가 높을수록 우울 증상이 심함" : "10문항 모두 평가해야 해석됩니다"}</small>
                    </div>
                    <div className="scale-cutoffs">
                      <b>평가 원칙</b>
                      <span>지난 한 주를 기준으로 평가</span>
                      <span>1번(겉으로 드러나는 슬픔)은 면담 중 관찰로 평가</span>
                      <span>앵커 사이 상태는 1·3·5점으로 평가</span>
                    </div>
                  </div>
                  <div className="severity-legend" aria-label="MADRS 결과 해석 기준">
                    <b>결과 해석</b>
                    <span className={madrs.complete && madrs.total <= 6 ? "active" : ""}>0–6 정상</span>
                    <span className={madrs.complete && madrs.total >= 7 && madrs.total <= 19 ? "active" : ""}>7–19 경도</span>
                    <span className={madrs.complete && madrs.total >= 20 && madrs.total <= 34 ? "active" : ""}>20–34 중등도</span>
                    <span className={madrs.complete && madrs.total >= 35 ? "active" : ""}>35–60 고도</span>
                  </div>
                  <AnchoredScale
                    scaleName="MADRS"
                    idPrefix="madrs"
                    items={MADRS_ITEMS}
                    scores={madrsScores}
                    activeCode={activeMadrsItem}
                    onActiveChange={setActiveMadrsItem}
                    onScore={(code, score) => setMadrsScores(toggleScore(code, score))}
                    renderExtra={renderMseLinks}
                  />
                  <p className="scale-note">MADRS는 교육받은 임상가가 면담과 관찰을 바탕으로 시행합니다. 해석 구간은 연구마다 조금씩 다르며 참고용으로만 쓰고 진단을 대신하지 않습니다. 문항 설명은 원척도를 요약 번역한 것이므로 기관에서 쓰는 공식 한국어판 지침을 우선하세요.</p>
                </div>
              )}
            </SubSection>

            <SubSection id="ymrs" number="05-4" title="YMRS · 조증평가척도" description="지난 한 주의 환자 보고, 직접 관찰 및 외부 정보를 종합하여 11개 항목을 평가합니다.">
              <ScaleToggle
                expanded={isScaleOpen("ymrs")}
                onToggle={() => toggleScale("ymrs")}
                label="YMRS 평가"
                summary={scaleSummary(ymrs, ymrsSeverity)}
              />
              {isScaleOpen("ymrs") && (
                <div className="collapsible-scale-content">
                  <div className="scale-overview ymrs-overview">
                    <div className="scale-total">
                      <span>YMRS 총점</span>
                      <strong>{ymrsTotal}</strong>
                      <small>/ 60</small>
                    </div>
                    <div className="scale-result">
                      <span>현재 해석</span>
                      <strong>{ymrsInterpretation}</strong>
                      <small>{ymrs.answered}/11문항 평가 · {ymrs.complete ? "4개 항목은 0·2·4·6·8점으로 가중 평가" : "11문항 모두 평가해야 해석됩니다"}</small>
                    </div>
                    <div className="scale-cutoffs">
                      <b>평가 원칙</b>
                      <span>정보가 불일치하면 더 심한 쪽으로 평가</span>
                      <span>점수 사이에서 확신이 없으면 높은 점수 선택</span>
                    </div>
                  </div>
                  <div className="severity-legend ymrs-legend" aria-label="YMRS 결과 해석 기준">
                    <b>결과 해석</b>
                    <span className={ymrs.complete && ymrsTotal < 13 ? "active" : ""}>0–12 기준 미만</span>
                    <span className={ymrs.complete && ymrsTotal >= 13 && ymrsTotal <= 19 ? "active" : ""}>13–19 최소 증상</span>
                    <span className={ymrs.complete && ymrsTotal >= 20 && ymrsTotal <= 25 ? "active" : ""}>20–25 경도 조증</span>
                    <span className={ymrs.complete && ymrsTotal >= 26 && ymrsTotal <= 37 ? "active" : ""}>26–37 중등도 조증</span>
                    <span className={ymrs.complete && ymrsTotal >= 38 ? "active" : ""}>38–60 중증 조증</span>
                  </div>
                  <AnchoredScale
                    scaleName="YMRS"
                    idPrefix="ymrs"
                    items={YMRS_ITEMS}
                    scores={ymrsScores}
                    activeCode={activeYmrsItem}
                    onActiveChange={setActiveYmrsItem}
                    onScore={(code, score) => setYmrsScores(toggleScore(code, score))}
                    renderExtra={renderMseLinks}
                  />
                  <p className="scale-note">YMRS는 교육받은 임상가가 환자 면담과 행동 관찰, 가족·치료진의 보고를 종합해 시행합니다. 결과 구간은 참고용이며 진단을 대신하지 않습니다.</p>
                </div>
              )}
            </SubSection>

            <SubSection id="panss" number="05-5" title="PANSS" description="지난 1주간의 증상을 면담과 관찰, 정보제공자 자료를 종합하여 1–7점으로 평가합니다.">
              <ScaleToggle
                expanded={isScaleOpen("panss")}
                onToggle={() => toggleScale("panss")}
                label="PANSS 평가"
                summary={scaleSummary(panss.all)}
              />
              {isScaleOpen("panss") && (
                <div className="collapsible-scale-content">
                  <div className="score-strip">
                    <Score label="양성척도" value={panss.positive.total} max={49} tone="red" progress={panss.positive} />
                    <Score label="음성척도" value={panss.negative.total} max={49} tone="blue" progress={panss.negative} />
                    <Score label="일반정신병리" value={panss.general.total} max={112} tone="gold" progress={panss.general} />
                    <Score label="PANSS 총점" value={panss.all.total} max={210} tone="dark" progress={panss.all} />
                  </div>
                  <div className="panss-scale"><b>채점 기준</b><span>1 없음</span><span>2 극히 경미</span><span>3 경미</span><span>4 중간</span><span>5 중고도</span><span>6 고도</span><span>7 최고도</span></div>
                  <div className="tabs" role="tablist">
                    {([["P", "양성척도 · 7"], ["N", "음성척도 · 7"], ["G", "일반정신병리 · 16"]] as const).map(([group, label]) => (
                      <button type="button" key={group} className={activeGroup === group ? "active" : ""} onClick={() => setActiveGroup(group)}>{label}</button>
                    ))}
                  </div>
                  <KeyboardHint keys="1–7" moveKeys="↑ ↓" />
                  <div className="panss-list" data-score-list>
                    {PANSS_ITEMS.filter((item) => item.group === activeGroup).map((item) => (
                      <div className="panss-row" key={item.code}>
                        <span className={`code code-${item.group.toLowerCase()}`}>{item.code}</span>
                        <div className="panss-info">
                          <div className="item-title-line">
                            <b>{item.name}</b>
                            <span className="item-english" lang="en">{item.englishName}</span>
                          </div>
                          <p>{item.definition}</p>
                          <details>
                            <summary>임상 예시 보기</summary>
                            <span>{item.example}</span>
                          </details>
                          {renderMseLinks(item.code)}
                        </div>
                        <div
                          className="score-buttons"
                          role="group"
                          aria-label={`${item.code} ${item.name} 점수`}
                          data-score-group
                          onKeyDown={(event) =>
                            handleScoreListKey(event, SEVEN_POINT_SCORES, scores[item.code], (score) =>
                              setScores(toggleScore(item.code, score)),
                            )
                          }
                        >
                          {SEVEN_POINT_SCORES.map((score) => (
                            <button type="button" key={score} className={scores[item.code] === score ? "selected" : ""} aria-pressed={scores[item.code] === score} onClick={() => setScores(toggleScore(item.code, score))}>{score}</button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="scale-note">PANSS는 교육받은 평가자가 공식 매뉴얼의 기준점(anchor point)에 따라 시행해야 합니다. 점수만으로 진단이나 처분을 결정하지 마세요.</p>
                </div>
              )}
            </SubSection>

            <SubSection id="bprs" number="05-6" title="BPRS" description="간편 정신과적 평가 척도의 18개 증상을 언어적 보고와 행동 관찰을 바탕으로 1–7점 평가합니다.">
              <ScaleToggle
                expanded={isScaleOpen("bprs")}
                onToggle={() => toggleScale("bprs")}
                label="BPRS 평가"
                summary={scaleSummary(bprs)}
              />
              {isScaleOpen("bprs") && (
                <div className="collapsible-scale-content">
                  <div className="score-strip bprs-score-strip">
                    <Score label="BPRS 총점" value={bprs.total} max={126} tone="dark" progress={bprs} />
                  </div>
                  <div className="panss-scale">
                    <b>채점 기준</b>
                    <span>1 없음</span><span>2 매우 경함</span><span>3 경함</span>
                    <span>4 중등도</span><span>5 약간 심함</span><span>6 심함</span><span>7 매우 심함</span>
                  </div>
                  <KeyboardHint keys="1–7" moveKeys="↑ ↓" />
                  <div className="panss-list bprs-list" data-score-list>
                    {BPRS_ITEMS.map((item) => (
                      <div className="panss-row" key={item.code}>
                        <span className="code code-b">{item.code}</span>
                        <div className="panss-info">
                          <div className="item-title-line">
                            <b>{item.name}</b>
                            <span className="item-english" lang="en">{item.englishName}</span>
                            <small>{item.source}</small>
                          </div>
                          <p>{item.definition}</p>
                          <details>
                            <summary>임상 예시 보기</summary>
                            <span>{item.example}</span>
                          </details>
                          {renderMseLinks(item.code)}
                        </div>
                        <div
                          className="score-buttons"
                          role="group"
                          aria-label={`${item.code} ${item.name} 점수`}
                          data-score-group
                          onKeyDown={(event) =>
                            handleScoreListKey(event, SEVEN_POINT_SCORES, bprsScores[item.code], (score) =>
                              setBprsScores(toggleScore(item.code, score)),
                            )
                          }
                        >
                          {SEVEN_POINT_SCORES.map((score) => (
                            <button
                              type="button"
                              key={score}
                              className={bprsScores[item.code] === score ? "selected" : ""}
                              aria-pressed={bprsScores[item.code] === score}
                              onClick={() => setBprsScores(toggleScore(item.code, score))}
                            >
                              {score}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="scale-note">BPRS는 면담에서 확인한 환자의 보고와 평가자가 관찰한 행동을 구분해 채점합니다. 척도 점수만으로 진단이나 처분을 결정하지 마세요.</p>
                </div>
              )}
            </SubSection>
          </Section>

          <Section id="ddx" number="06" title="감별진단 · 의학적 원인 감별" description="정신과 증상처럼 보이는 신경과·내과·감염·약물 원인을 확인합니다. 기질적 원인을 시사하는 소견부터 체크하세요.">
            {ddxFlagCount > 0 && (
              <div className="scale-alert" role="status">
                <span aria-hidden="true">!</span>
                <p><b>기질적 원인 시사 소견 {ddxFlagCount}개</b> 정신과 진단 전에 기본 선별검사와 아래 감별 질환을 확인하세요.</p>
              </div>
            )}

            <div className="ddx-block">
              <div className="ddx-block-heading">
                <h3>기질적 원인 시사 소견</h3>
                <p>하나라도 있으면 일차성 정신질환으로 단정하기 전에 의학적 원인을 먼저 배제합니다.</p>
              </div>
              <div className="mse-options ddx-flags">
                {DDX_RED_FLAGS.map((flag) => {
                  const finding = form[`ddxFlag_${flag.key}`];
                  return (
                    <div className={`mse-option ${finding ?? ""}`} key={flag.key}>
                      <div className="mse-option-text">
                        <b>{flag.label}</b>
                        <small>{flag.detail}</small>
                      </div>
                      <div className="mse-finding" role="group" aria-label={`${flag.label} 소견`}>
                        {(["present", "absent"] as const).map((option) => (
                          <button
                            type="button"
                            key={option}
                            className={option}
                            aria-pressed={finding === option}
                            onClick={() => toggleFormValue(`ddxFlag_${flag.key}`, option)}
                          >
                            {option === "present" ? "+ 있음" : "− 없음"}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="ddx-block">
              <div className="ddx-block-heading">
                <h3>기본 선별검사</h3>
                <p>시행했거나 결과를 확인한 검사를 누르세요. 요약에 함께 기록됩니다.</p>
              </div>
              <div className="ddx-chips" role="group" aria-label="시행한 선별검사">
                {DDX_WORKUP.map((lab) => {
                  const done = form[`ddxLab_${lab.key}`] === "done";
                  return (
                    <button
                      type="button"
                      key={lab.key}
                      className={done ? "selected" : ""}
                      aria-pressed={done}
                      onClick={() => toggleFormValue(`ddxLab_${lab.key}`, "done")}
                    >
                      {done && <span aria-hidden="true">✓ </span>}{lab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ddx-block">
              <div className="ddx-block-heading">
                <h3>흔히 헷갈리는 질환</h3>
                <p>분과나 환자의 주된 증상으로 좁혀 보고, 질환마다 의심·배제를 표시합니다.</p>
              </div>
              <div className="ddx-tabs" role="tablist" aria-label="감별 질환 분과">
                {([{ key: "all", title: "전체" }, ...DDX_CATEGORIES] as Array<{ key: DdxCategory | "all"; title: string }>).map((category) => {
                  const marked = DDX_CONDITIONS.filter((condition) =>
                    (category.key === "all" || condition.category === category.key) && form[`ddx_${condition.code}`]).length;
                  return (
                    <button
                      type="button"
                      role="tab"
                      key={category.key}
                      className={ddxCategory === category.key ? "active" : ""}
                      aria-selected={ddxCategory === category.key}
                      onClick={() => setDdxCategory(category.key)}
                    >
                      {category.title}
                      {marked > 0 && <span aria-label={`${marked}개 표시함`}>{marked}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="ddx-symptom-filter" role="group" aria-label="주된 증상으로 거르기">
                <span>주된 증상</span>
                {DDX_SYMPTOMS.map((symptom) => (
                  <button
                    type="button"
                    key={symptom.key}
                    className={ddxSymptom === symptom.key ? "selected" : ""}
                    aria-pressed={ddxSymptom === symptom.key}
                    onClick={() => setDdxSymptom((current) => current === symptom.key ? null : symptom.key)}
                  >
                    {symptom.label}
                  </button>
                ))}
              </div>
              <div className="ddx-count">
                <p>{visibleDdx.length}개 질환{ddxSymptom ? ` · ${DDX_SYMPTOMS.find((symptom) => symptom.key === ddxSymptom)?.label} 양상을 보일 수 있는 질환만 표시` : ""}</p>
                <button
                  type="button"
                  onClick={() => setDdxExpanded((current) => ({
                    ...current,
                    ...Object.fromEntries(visibleDdx.map((condition) => [condition.code, !allDdxOpen])),
                  }))}
                >
                  {allDdxOpen ? "모두 접기" : "모두 펼치기"}
                </button>
              </div>
              <div className="ddx-list">
                {visibleDdx.map((condition) => {
                  const status = form[`ddx_${condition.code}`];
                  const category = DDX_CATEGORIES.find((item) => item.key === condition.category);
                  const open = isDdxOpen(condition.code);
                  return (
                    <article className={`ddx-card ${status ?? ""} ${open ? "open" : ""}`} key={condition.code}>
                      <header>
                        <div>
                          <em>{category?.title}</em>
                          <h4>{condition.name}</h4>
                          <span>{condition.englishName}</span>
                        </div>
                        <div className="mse-finding" role="group" aria-label={`${condition.name} 감별 판단`}>
                          <button
                            type="button"
                            className="present"
                            aria-pressed={status === "suspected"}
                            onClick={() => toggleFormValue(`ddx_${condition.code}`, "suspected")}
                          >
                            의심
                          </button>
                          <button
                            type="button"
                            className="absent"
                            aria-pressed={status === "excluded"}
                            onClick={() => toggleFormValue(`ddx_${condition.code}`, "excluded")}
                          >
                            배제
                          </button>
                        </div>
                      </header>
                      <p className="ddx-mimic"><b>이렇게 오인됩니다</b>{condition.mimics}</p>
                      <button
                        type="button"
                        className={`ddx-more ${open ? "expanded" : ""}`}
                        aria-expanded={open}
                        aria-controls={`ddx-detail-${condition.code}`}
                        onClick={() => setDdxExpanded((current) => ({ ...current, [condition.code]: !open }))}
                      >
                        <span>
                          <span className="ddx-more-long">{open ? "감별 포인트 접기" : `감별 포인트 ${condition.clues.length}개 · 권장 검사`}</span>
                          <span className="ddx-more-short">{open ? "접기" : "자세히"}</span>
                          {!open && condition.caution && <i>주의</i>}
                        </span>
                        <span aria-hidden="true">⌄</span>
                      </button>
                      {open && (
                        <div className="ddx-detail" id={`ddx-detail-${condition.code}`}>
                          <div className="ddx-clues">
                            <b>감별 포인트</b>
                            <ul>{condition.clues.map((clue) => <li key={clue}>{clue}</li>)}</ul>
                          </div>
                          <p className="ddx-workup"><b>권장 검사</b>{condition.workup}</p>
                          {condition.caution && <p className="ddx-caution"><span aria-hidden="true">!</span>{condition.caution}</p>}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>

            <Field label="감별진단 메모">
              <textarea
                rows={3}
                value={form.ddxNote || ""}
                onChange={(e) => setField("ddxNote", e.target.value)}
                placeholder="검사 결과, 협진 의뢰(신경과·내과), 추가로 확인할 사항"
              />
            </Field>
            <p className="scale-note">이 목록은 흔히 혼동되는 질환을 간추린 참고 자료입니다. 모든 의학적 원인을 포괄하지 않으며, 최종 판단은 진찰과 검사 결과를 종합해 내립니다.</p>
          </Section>

          <Section id="dsm" number="07" title="DSM-5-TR 진단 보조" description="주호소 증상에서 후보 진단을 찾고, 진단기준을 하나씩 점검합니다. 증상 → 공통 확인 사항 → 기준 점검 순서로 진행하세요.">
            <DsmDiagnosis
              form={form}
              setField={setField}
              toggleFormValue={toggleFormValue}
              mseSelections={mseSelections}
              organicAlerts={ddxFlagCount + DDX_CONDITIONS.filter((condition) => form[`ddx_${condition.code}`] === "suspected").length}
              onJump={jumpTo}
            />
          </Section>

          <Section id="summary" number="08" title="임상 평가 및 요약" description="진단적 인상과 계획을 입력한 뒤 전체 기록을 복사합니다.">
            <div className="stack">
              <Field label="진단적 인상"><textarea rows={3} value={form.impression || ""} onChange={(e) => setField("impression", e.target.value)} placeholder="주요 진단 및 감별진단, 근거" /></Field>
              <Field label="의학적 감별 / 검사"><textarea rows={3} value={form.medicalWorkup || ""} onChange={(e) => setField("medicalWorkup", e.target.value)} placeholder="섬망·물질·신경학적/내과적 원인 평가, 검사 결과" /></Field>
              <Field label="치료 및 처분 계획"><textarea rows={4} value={form.plan || ""} onChange={(e) => setField("plan", e.target.value)} placeholder="약물, 입원/귀가, 추적진료, 보호자 교육 및 안전계획" /></Field>
              <Field label="평가자"><input value={form.clinician || ""} onChange={(e) => setField("clinician", e.target.value)} placeholder="성명 / 직위" /></Field>
            </div>
            <div className="summary-preview">
              <div className="summary-heading">
                <div><span>TEXT PREVIEW</span><h3>평가 기록 미리보기</h3></div>
                <div className="summary-actions">
                  <button type="button" onClick={copySummary}>{copyState === "idle" ? "전체 평가 복사" : copyLabel}</button>
                  <button type="button" className="export-button" onClick={exportSummary}>TXT 저장 위치 선택</button>
                </div>
              </div>
              <pre>{summaryText}</pre>
            </div>
          </Section>
          <div className="bottom-reset">
            <div><b>새로운 평가를 시작하시나요?</b><span>현재 입력 내용을 모두 지우고 초기 상태로 돌아갑니다.</span></div>
            <button type="button" className="reset-button" onClick={resetAssessment}>내용 전체 초기화</button>
          </div>
        </div>
      </div>
      <div className={`quick-copy-bar ${activeSection === "summary" ? "is-hidden" : ""}`} aria-hidden={activeSection === "summary" || undefined}>
        <button
          type="button"
          className="quick-view"
          onClick={() => jumpTo("summary")}
          tabIndex={activeSection === "summary" ? -1 : undefined}
        >
          요약 보기
        </button>
        <button
          type="button"
          className={`quick-copy ${copyState}`}
          onClick={copySummary}
          disabled={!hasContent}
          tabIndex={activeSection === "summary" ? -1 : undefined}
          aria-live="polite"
        >
          {copyLabel}
        </button>
      </div>
      {(undoDraft || draftRestored) && (
        <div className="app-toast" role="status" aria-live="polite">
          {undoDraft ? (
            <>
              <span>입력 내용을 모두 초기화했습니다.</span>
              <button type="button" className="toast-action" onClick={undoReset}>되돌리기</button>
              <button type="button" className="toast-close" onClick={dismissUndo} aria-label="알림 닫기">×</button>
            </>
          ) : (
            <>
              <span>이 탭에 임시 저장된 평가 내용을 불러왔습니다.</span>
              <button type="button" className="toast-close" onClick={() => setDraftRestored(false)} aria-label="알림 닫기">×</button>
            </>
          )}
        </div>
      )}
      <footer>
        <b>JNUH PSY</b>
        <span>의료진용 임상 기록 보조 도구 · 환자 안전과 기관 지침을 우선하세요.</span>
        <span className="developer-credit">Developed by JB, Last updated {process.env.NEXT_PUBLIC_BUILD_DATE}</span>
      </footer>
    </main>
  );
}

/** 척도 문항과 관련된 MSE 소견. 현재 MSE 기록 상태를 함께 보여 주고, 누르면 해당 MSE 영역으로 이동합니다. */
function MseLinks({
  code,
  selections,
  onOpen,
}: {
  code: string;
  selections: MseFindings;
  onOpen: (sectionKey: string) => void;
}) {
  const labels = SCALE_MSE_LINKS[code];
  if (!labels?.length) return null;
  return (
    <div className="mse-links">
      <span>관련 MSE</span>
      {labels.map((label) => {
        const section = MSE_SECTION_OF[label];
        const finding = section ? selections[section]?.[label] : undefined;
        const state = finding === "present" ? "있음" : finding === "absent" ? "없음" : "미평가";
        return (
          <button
            type="button"
            key={label}
            className={finding ?? ""}
            onClick={() => section && onOpen(section)}
            title={`MSE에서 ${state}. 눌러서 MSE 해당 영역으로 이동`}
            aria-label={`관련 MSE 소견 ${label}, ${state}. MSE 해당 영역으로 이동`}
          >
            {finding === "present" && <b aria-hidden="true">+</b>}
            {finding === "absent" && <b aria-hidden="true">−</b>}
            {label}
          </button>
        );
      })}
    </div>
  );
}

function AnchoredScale({
  scaleName,
  idPrefix,
  items,
  scores,
  activeCode,
  onActiveChange,
  onScore,
  renderExtra,
}: {
  scaleName: string;
  idPrefix: string;
  items: AnchoredItem[];
  scores: ScoreMap;
  activeCode: string;
  onActiveChange: (code: string) => void;
  onScore: (code: string, score: number) => void;
  /** 문항 아래에 덧붙일 내용(관련 MSE 소견 등) */
  renderExtra?: (code: string) => ReactNode;
}) {
  const activeIndex = Math.max(0, items.findIndex((item) => item.code === activeCode));
  const active = items[activeIndex];
  const previous = items[activeIndex - 1];
  const next = items[activeIndex + 1];
  const tabsRef = useRef<HTMLDivElement>(null);
  const anchorsRef = useRef<HTMLDivElement>(null);
  // 키보드로 문항을 바꾼 경우에만 새 문항의 점수 버튼으로 포커스를 옮깁니다.
  const focusAnchorsOnChange = useRef(false);
  const scoreLabel = (code: string) =>
    scores[code] === undefined ? "미평가" : `${scores[code]}점`;

  // 현재 문항 탭을 가로 스크롤의 가운데로 옮깁니다.
  useEffect(() => {
    const container = tabsRef.current;
    const tab = container?.querySelector<HTMLElement>(`[data-code="${active.code}"]`);
    if (!container || !tab) return;
    const left =
      tab.getBoundingClientRect().left - container.getBoundingClientRect().left + container.scrollLeft;
    container.scrollTo({ left: left - (container.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [active.code]);

  useEffect(() => {
    if (!focusAnchorsOnChange.current) return;
    focusAnchorsOnChange.current = false;
    const anchors = anchorsRef.current;
    const button =
      anchors?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? anchors?.querySelector<HTMLElement>("button");
    button?.focus({ preventScroll: true });
  }, [active.code]);

  const moveTo = (item: AnchoredItem | undefined) => {
    if (!item) return;
    focusAnchorsOnChange.current = true;
    onActiveChange(item.code);
  };

  // 숫자키로 점수, ←/→로 문항 이동, Delete·Backspace로 지우기.
  // 탭 목록에서는 ←/→가 탭 이동이므로 포커스를 점수 버튼으로 옮기지 않습니다.
  const handlePanelKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!isPlainKey(event)) return;
    const current = scores[active.code];
    if (/^[0-9]$/.test(event.key)) {
      const score = Number(event.key);
      if (!active.anchors.some((anchor) => anchor.score === score)) return;
      event.preventDefault();
      if (current !== score) onScore(active.code, score);
      if (next) moveTo(next);
      else anchorsRef.current?.querySelector<HTMLElement>(`[data-score="${score}"]`)?.focus();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      if (current === undefined) return;
      event.preventDefault();
      onScore(active.code, current);
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const target = event.key === "ArrowRight" ? next : previous;
      if (!target) return;
      event.preventDefault();
      if ((event.target as HTMLElement).closest('[role="tablist"]')) {
        onActiveChange(target.code);
        requestAnimationFrame(() =>
          tabsRef.current?.querySelector<HTMLElement>(`[data-code="${target.code}"]`)?.focus(),
        );
      } else {
        moveTo(target);
      }
    }
  };

  const selectScore = (score: number) => {
    const isNewSelection = scores[active.code] !== score;
    onScore(active.code, score);
    // 점수를 고르면 다음 문항으로 넘어갑니다. 같은 점수를 다시 눌러 취소할 때는 머무릅니다.
    if (isNewSelection && next) onActiveChange(next.code);
  };

  return (
    <>
      <div className="ymrs-tabs" role="tablist" aria-label={`${scaleName} 세부 항목`} ref={tabsRef} onKeyDown={handlePanelKey}>
        {items.map((item, index) => (
          <button
            type="button"
            role="tab"
            aria-selected={active.code === item.code}
            aria-controls={`${idPrefix}-panel-${item.code}`}
            className={active.code === item.code ? "active" : ""}
            key={item.code}
            data-code={item.code}
            onClick={() => onActiveChange(item.code)}
          >
            <span>{index + 1}</span>
            <b>{item.name}</b>
            <small>{scoreLabel(item.code)}</small>
          </button>
        ))}
      </div>
      <article className="ymrs-panel" id={`${idPrefix}-panel-${active.code}`} role="tabpanel" onKeyDown={handlePanelKey}>
        <div className="ymrs-panel-heading">
          <div>
            <span>{active.code}</span>
            <div><h3>{active.name}</h3><small>{active.englishName}</small></div>
          </div>
          <strong>{scoreLabel(active.code)}</strong>
        </div>
        <div className={`ymrs-reference-grid ${active.questions.length ? "" : "criterion-only"}`}>
          {active.questions.length > 0 && (
            <section className="ymrs-questions">
              <h4>표준질문</h4>
              <ul>
                {active.questions.map((question) => <li key={question}>{question}</li>)}
              </ul>
            </section>
          )}
          <aside className="ymrs-criterion">
            <h4>평가기준</h4>
            <p>{active.criterion}</p>
          </aside>
        </div>
        {renderExtra?.(active.code)}
        <div className="ymrs-anchor-heading">
          <h4>점수 선택</h4>
          <span>해당 항목의 지난 한 주 중 가장 심한 상태를 기준으로 선택</span>
        </div>
        <div className="ymrs-anchors" ref={anchorsRef}>
          {active.anchors.map((anchor) => {
            const selected = scores[active.code] === anchor.score;
            return (
              <button
                type="button"
                className={selected ? "selected" : ""}
                aria-pressed={selected}
                key={anchor.score}
                data-score={anchor.score}
                onClick={() => selectScore(anchor.score)}
              >
                <strong>{anchor.score}</strong>
                <span>{anchor.label}</span>
              </button>
            );
          })}
        </div>
        <div className="scale-stepper">
          <button type="button" onClick={() => previous && onActiveChange(previous.code)} disabled={!previous} aria-keyshortcuts="ArrowLeft">
            ← 이전 문항
          </button>
          <span>
            {activeIndex + 1} / {items.length} · 점수를 고르면 다음 문항으로 넘어갑니다
            <small className="keyboard-hint-inline">숫자키 점수 · <kbd>←</kbd> <kbd>→</kbd> 문항 이동</small>
          </span>
          <button type="button" onClick={() => next && onActiveChange(next.code)} disabled={!next} aria-keyshortcuts="ArrowRight">
            다음 문항 →
          </button>
        </div>
      </article>
    </>
  );
}

function KeyboardHint({ keys, moveKeys }: { keys: string; moveKeys: string }) {
  return (
    <p className="keyboard-hint">
      <b>키보드</b>
      점수 버튼에 포커스한 뒤 <kbd>{keys}</kbd> 점수 입력 · <kbd>{moveKeys}</kbd> 문항 이동 · <kbd>Delete</kbd> 지우기
    </p>
  );
}

function NavBadge({ status }: { status?: SectionStatus }) {
  if (!status || status.state === "empty" || !status.badge) return null;
  const className = ["nav-badge", status.state, status.tone].filter(Boolean).join(" ");
  return (
    <span className={className}>
      <span aria-hidden="true">{status.badge}</span>
      <span className="sr-only">, {status.description}</span>
    </span>
  );
}

function BinaryChoice({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="binary-choice" role="group" aria-label={`${label} 응답`}>
      {["예", "아니오"].map((choice) => (
        <button
          type="button"
          key={choice}
          className={value === choice ? "selected" : ""}
          aria-pressed={value === choice}
          onClick={() => onChange(value === choice ? "" : choice)}
        >
          {choice}
        </button>
      ))}
    </div>
  );
}

function Section({ id, number, title, description, urgent, children }: { id: string; number: string; title: string; description: string; urgent?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className={`form-section ${urgent ? "urgent" : ""}`}>
      <div className="section-heading"><span>{number}</span><div><h2>{title}</h2><p>{description}</p></div></div>
      <div className="section-body">{children}</div>
    </section>
  );
}

function SubSection({ id, number, title, description, children }: { id: string; number: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="form-subsection" aria-labelledby={`${id}-title`}>
      <div className="subsection-heading">
        <span>{number}</span>
        <div><h3 id={`${id}-title`}>{title}</h3><p>{description}</p></div>
      </div>
      <div className="subsection-body">{children}</div>
    </section>
  );
}

function ScaleJumpBar({ statuses, onJump }: { statuses: Record<string, SectionStatus>; onJump: (id: string) => void }) {
  return (
    <nav className="scale-jump" aria-label="평가척도 바로가기">
      {SCALE_SUBSECTIONS.map(([id, label], index) => (
        <button type="button" key={id} className={statuses[id]?.state ?? "empty"} onClick={() => onJump(id)}>
          <span>05-{index + 1}</span>{label}
          <NavBadge status={statuses[id]} />
        </button>
      ))}
    </nav>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className="field"><span>{label}{required && <i>필수</i>}</span>{children}</label>;
}

function Score({ label, value, max, tone, progress }: { label: string; value: number; max: number; tone: string; progress?: ScaleProgress }) {
  const incomplete = progress && !progress.complete;
  return (
    <div className={`score-card ${tone}`}>
      <span>{label}{incomplete && ` · ${progress.answered}/${progress.count}`}</span>
      <strong>{progress && !progress.started ? "—" : value}</strong>
      <small>/ {max}{incomplete && progress.started ? " (부분합)" : ""}</small>
    </div>
  );
}

function ScaleToggle({ expanded, onToggle, label, summary }: { expanded: boolean; onToggle: () => void; label: string; summary: string }) {
  return (
    <button
      type="button"
      className={`scale-toggle ${expanded ? "expanded" : ""}`}
      aria-expanded={expanded}
      onClick={onToggle}
    >
      <span><b>{label}</b><small>{summary}</small></span>
      <strong>{expanded ? "평가 접기" : "평가 펼치기"}<i aria-hidden="true">⌄</i></strong>
    </button>
  );
}
