// DSM-5-TR 진단 보조: 주호소 증상에서 후보 진단을 찾고 진단기준 충족 여부를 점검합니다.
// 기준 문구는 DSM-5-TR(APA, 2022) 진단기준을 임상 점검용으로 짧게 요약한 것이며 원문이 아닙니다.
// 증상 정의는 Sims의 『마음의 증상과 징후』(5판)의 기술 정신병리학 용어를 참고했습니다.
// 최종 진단은 반드시 원문 기준과 임상 판단으로 확인하세요.

export type DsmSymptomKey =
  // 기분·우울
  | "depressedMood" | "anhedonia" | "appetiteChange" | "insomnia" | "hypersomnia"
  | "psychomotorAgitation" | "psychomotorRetardation" | "fatigue" | "worthlessness"
  | "poorConcentration" | "suicidalThoughts" | "hopelessness"
  // 조증
  | "elevatedMood" | "irritableMood" | "increasedEnergy" | "grandiosity" | "decreasedSleepNeed"
  | "pressuredSpeech" | "racingThoughts" | "distractibility" | "goalDirected" | "riskyBehavior"
  // 정신증
  | "delusions" | "hallucinations" | "disorganizedSpeech" | "disorganizedBehavior" | "negativeSymptoms"
  // 불안·강박
  | "panicAttacks" | "excessiveWorry" | "restlessness" | "muscleTension" | "socialFear"
  | "agoraFear" | "obsessions" | "compulsions"
  // 외상·스트레스
  | "intrusiveMemories" | "nightmares" | "flashbacks" | "cueReactivity" | "traumaAvoidance"
  | "negativeCognition" | "detachment" | "hypervigilance" | "startle" | "dissociation"
  // 의식·인지
  | "inattention" | "fluctuation" | "disorientation" | "memoryImpairment" | "cognitiveDecline"
  // 물질
  | "alcoholUse" | "substanceUse" | "withdrawalSigns";

export type DsmSymptom = { key: DsmSymptomKey; label: string; hint: string };

export const DSM_SYMPTOM_GROUPS: Array<{ key: string; label: string; symptoms: DsmSymptom[] }> = [
  {
    key: "mood",
    label: "기분·우울",
    symptoms: [
      { key: "depressedMood", label: "우울한 기분", hint: "거의 하루 종일 슬프거나 공허함, 자주 울먹임" },
      { key: "anhedonia", label: "흥미·즐거움 저하", hint: "거의 모든 활동에서 흥미나 즐거움을 느끼지 못함" },
      { key: "appetiteChange", label: "식욕·체중 변화", hint: "식욕 감소/증가, 한 달 5% 이상 체중 변화" },
      { key: "insomnia", label: "불면", hint: "잠들기 어려움, 자주 깸, 새벽에 깨서 다시 못 잠" },
      { key: "hypersomnia", label: "과다수면", hint: "평소보다 훨씬 오래 잠" },
      { key: "psychomotorAgitation", label: "정신운동 초조", hint: "가만히 있지 못하고 서성임 (관찰 가능)" },
      { key: "psychomotorRetardation", label: "정신운동 지연", hint: "말과 움직임이 느려짐 (관찰 가능)" },
      { key: "fatigue", label: "피로·활력 저하", hint: "거의 매일 지치고 기운이 없음" },
      { key: "worthlessness", label: "무가치감·죄책감", hint: "자신이 쓸모없다고 느끼거나 지나친 죄책감, 낮은 자존감" },
      { key: "poorConcentration", label: "집중력·결정력 저하", hint: "생각이나 집중이 어렵고 결정을 못 내림" },
      { key: "suicidalThoughts", label: "죽음·자살 사고", hint: "반복되는 죽음 생각, 자살 사고·계획·시도" },
      { key: "hopelessness", label: "절망감", hint: "앞날에 희망이 없다고 느낌" },
    ],
  },
  {
    key: "mania",
    label: "조증·고양",
    symptoms: [
      { key: "elevatedMood", label: "들뜬·고양된 기분", hint: "평소와 다르게 지나치게 들뜨거나 의기양양함" },
      { key: "irritableMood", label: "과민한 기분", hint: "사소한 일에도 쉽게 짜증·화를 냄" },
      { key: "increasedEnergy", label: "활동·에너지 증가", hint: "비정상적으로 활력이 넘치고 활동량이 늘어남" },
      { key: "grandiosity", label: "과대성", hint: "자존감이 부풀고 특별한 능력·지위가 있다고 여김" },
      { key: "decreasedSleepNeed", label: "수면 욕구 감소", hint: "3시간만 자도 개운하다고 느낌" },
      { key: "pressuredSpeech", label: "말이 많아짐", hint: "평소보다 말이 많고 멈추기 어려움 (압출언어)" },
      { key: "racingThoughts", label: "사고의 비약", hint: "생각이 빠르게 꼬리를 물고 이어지거나 질주하는 느낌" },
      { key: "distractibility", label: "주의산만", hint: "사소한 외부 자극에 주의가 쉽게 흐트러짐" },
      { key: "goalDirected", label: "목표지향 활동 증가", hint: "일·사교·성적 활동이 늘거나 목적 없는 초조" },
      { key: "riskyBehavior", label: "위험한 쾌락 추구", hint: "무분별한 소비, 성적 일탈, 무모한 투자" },
    ],
  },
  {
    key: "psychosis",
    label: "정신증",
    symptoms: [
      { key: "delusions", label: "망상", hint: "반대 증거에도 흔들리지 않는 잘못된 확신 (피해·과대·관계 등)" },
      { key: "hallucinations", label: "환각", hint: "외부 자극 없이 생기는 지각 (환청, 환시 등)" },
      { key: "disorganizedSpeech", label: "와해된 언어", hint: "탈선, 연상 이완, 지리멸렬" },
      { key: "disorganizedBehavior", label: "와해·긴장증 행동", hint: "목적 없는 기이한 행동, 긴장증적 자세·무반응" },
      { key: "negativeSymptoms", label: "음성 증상", hint: "감정 표현 감소, 무의욕, 사회적 위축" },
    ],
  },
  {
    key: "anxiety",
    label: "불안·강박",
    symptoms: [
      { key: "panicAttacks", label: "예기치 못한 공황발작", hint: "몇 분 안에 최고조에 이르는 갑작스러운 극심한 공포" },
      { key: "excessiveWorry", label: "과도한 걱정", hint: "여러 일에 대해 통제하기 어려운 걱정이 대부분의 날 지속" },
      { key: "restlessness", label: "안절부절·긴장감", hint: "초조하고 신경이 곤두선 느낌" },
      { key: "muscleTension", label: "근육 긴장", hint: "어깨·목 등이 늘 뭉치고 긴장됨" },
      { key: "socialFear", label: "사회적 상황 공포", hint: "남들에게 평가받을 수 있는 상황이 두렵고 피함" },
      { key: "agoraFear", label: "광장공포 상황", hint: "대중교통, 군중, 혼자 외출 등 탈출이 어려운 상황이 두려움" },
      { key: "obsessions", label: "강박사고", hint: "원치 않는데 반복적으로 떠오르는 생각·충동·심상" },
      { key: "compulsions", label: "강박행동", hint: "불안을 줄이려고 반복하는 행동이나 정신적 행위 (확인, 씻기, 세기)" },
    ],
  },
  {
    key: "trauma",
    label: "외상·스트레스",
    symptoms: [
      { key: "intrusiveMemories", label: "침습적 기억", hint: "외상 기억이 원치 않게 반복해서 떠오름" },
      { key: "nightmares", label: "외상 관련 악몽", hint: "사건과 관련된 고통스러운 꿈이 반복됨" },
      { key: "flashbacks", label: "플래시백", hint: "사건이 다시 일어나는 것처럼 느끼거나 행동함" },
      { key: "cueReactivity", label: "단서 노출 시 고통", hint: "사건을 떠올리게 하는 단서에 심한 고통·신체반응" },
      { key: "traumaAvoidance", label: "외상 관련 회피", hint: "관련된 생각·감정·장소·사람을 피하려 애씀" },
      { key: "negativeCognition", label: "부정적 신념·자기비난", hint: "\"나는 나쁘다\", \"세상은 위험하다\", 사건에 대한 왜곡된 비난" },
      { key: "detachment", label: "분리감·긍정 감정 상실", hint: "타인과 동떨어진 느낌, 행복·사랑을 느끼지 못함" },
      { key: "hypervigilance", label: "과각성·과경계", hint: "늘 위험을 살피고 경계함" },
      { key: "startle", label: "과장된 놀람 반응", hint: "작은 소리에도 크게 놀람" },
      { key: "dissociation", label: "이인증·비현실감", hint: "자신이나 주변이 낯설고 비현실적으로 느껴짐" },
    ],
  },
  {
    key: "cognition",
    label: "의식·인지",
    symptoms: [
      { key: "inattention", label: "주의력·의식 저하", hint: "주의를 집중·유지·전환하지 못하고 주변 인식이 흐려짐" },
      { key: "fluctuation", label: "급성 발병·하루 중 변동", hint: "수 시간~수 일 사이 발생, 시간대에 따라 오락가락함" },
      { key: "disorientation", label: "지남력 장애", hint: "시간·장소·사람을 혼동함" },
      { key: "memoryImpairment", label: "기억력 저하", hint: "최근 일을 기억하지 못함" },
      { key: "cognitiveDecline", label: "점진적 인지 저하", hint: "이전보다 인지 기능이 뚜렷하게 떨어져 일상에 도움이 필요함" },
    ],
  },
  {
    key: "substance",
    label: "물질",
    symptoms: [
      { key: "alcoholUse", label: "문제성 음주", hint: "잦은 과음, 조절 실패, 최근 음주" },
      { key: "substanceUse", label: "약물·물질 사용", hint: "처방약 오남용, 불법약물, 새 약물 시작·중단" },
      { key: "withdrawalSigns", label: "금단 증상", hint: "중단 후 떨림, 발한, 빈맥, 불면, 초조" },
    ],
  },
];

export const DSM_SYMPTOMS: DsmSymptom[] = DSM_SYMPTOM_GROUPS.flatMap((group) => group.symptoms);

/** 여러 진단에 공통으로 쓰이는 확인 사항. 있음/없음을 한 번만 답하면 관련 기준에 함께 반영됩니다. */
export type DsmFactKey = "impairment" | "noOrganic" | "noManiaHistory" | "traumaExposure" | "stressor";

export const DSM_FACTS: Array<{ key: DsmFactKey; label: string; detail: string }> = [
  { key: "impairment", label: "임상적으로 의미 있는 고통·기능 손상", detail: "사회·직업 등 중요한 영역의 기능이 떨어지거나 뚜렷한 고통이 있음" },
  { key: "noOrganic", label: "물질·약물·의학적 상태로 설명되지 않음", detail: "감별진단 섹션에서 기질적 원인을 확인한 뒤 답하세요" },
  { key: "noManiaHistory", label: "조증·경조증 삽화 과거력 없음", detail: "물질이나 의학적 상태로 유발된 삽화만 있었다면 '없음'에 해당" },
  { key: "traumaExposure", label: "외상 사건 노출", detail: "실제 또는 위협적인 죽음, 심각한 부상, 성폭력을 직접 겪거나 목격·전해 들음" },
  { key: "stressor", label: "확인 가능한 스트레스 요인", detail: "증상 시작 전 3개월 안에 뚜렷한 스트레스 요인이 있었음" },
];

/** 주 증상 지속 기간. [minDays, maxDays) 범위로 기간 기준을 자동 판정합니다. */
export const DSM_DURATIONS: Array<{ key: string; label: string; min: number; max: number }> = [
  { key: "lt1d", label: "1일 미만", min: 0, max: 1 },
  { key: "1to3d", label: "1–3일", min: 1, max: 4 },
  { key: "4to6d", label: "4–6일", min: 4, max: 7 },
  { key: "1to2w", label: "1–2주", min: 7, max: 14 },
  { key: "2wto1m", label: "2주–1개월", min: 14, max: 30 },
  { key: "1to3m", label: "1–3개월", min: 30, max: 90 },
  { key: "3to6m", label: "3–6개월", min: 90, max: 180 },
  { key: "6mto2y", label: "6개월–2년", min: 180, max: 730 },
  { key: "gt2y", label: "2년 이상", min: 730, max: Infinity },
];

export type DsmItem = {
  id: string;
  label: string;
  /** 이 중 하나라도 주호소 증상으로 선택되면 자동으로 '있음'으로 봅니다. */
  symptoms?: DsmSymptomKey[];
  fact?: DsmFactKey;
};

/** 모든 기준 공통 속성 */
type DsmCriterionBase = {
  id: string;
  label: string;
  /** 접힌 카드에서 남은 기준을 보여 줄 짧은 이름 */
  short?: string;
  /** 기능 손상·원인 배제처럼 여러 진단에 공통인 기준. 진행 막대 계산에서 뺍니다. */
  shared?: boolean;
};

export type DsmCountCriterion = DsmCriterionBase & {
  kind: "count";
  items: DsmItem[];
  min: number;
  /** 이 항목 중 적어도 하나는 있어야 합니다 (예: 우울 기분 또는 흥미 저하). */
  requireOneOf?: string[];
  /** 선택한 증상에 따라 필요한 개수가 바뀌는 경우 (예: 과민한 기분만 있으면 조증 B는 4개). */
  minFn?: (hasSymptom: (key: DsmSymptomKey) => boolean) => { min: number; reason: string } | undefined;
};

export type DsmCheckCriterion = DsmCriterionBase & {
  kind: "check";
  symptoms?: DsmSymptomKey[];
  fact?: DsmFactKey;
};

export type DsmDurationCriterion = DsmCriterionBase & {
  kind: "duration";
  minDays: number;
  maxDays?: number;
};

export type DsmCriterion = DsmCountCriterion | DsmCheckCriterion | DsmDurationCriterion;

export type DsmChapter = "psychotic" | "bipolar" | "depressive" | "anxiety" | "ocd" | "trauma" | "substance" | "neurocognitive" | "sleep";

export const DSM_CHAPTERS: Array<{ key: DsmChapter; title: string }> = [
  { key: "psychotic", title: "조현병 스펙트럼" },
  { key: "bipolar", title: "양극성" },
  { key: "depressive", title: "우울" },
  { key: "anxiety", title: "불안" },
  { key: "ocd", title: "강박" },
  { key: "trauma", title: "외상·스트레스" },
  { key: "substance", title: "물질" },
  { key: "neurocognitive", title: "신경인지" },
  { key: "sleep", title: "수면" },
];

export type DsmDisorder = {
  code: string;
  icd: string;
  chapter: DsmChapter;
  name: string;
  englishName: string;
  criteria: DsmCriterion[];
  /** 기준을 볼 때 함께 확인할 점 */
  note?: string;
  /** 심각도 평가에 쓸 수 있는 앱 안의 척도 섹션 */
  scales?: Array<{ id: string; label: string }>;
};

const ORGANIC: DsmCheckCriterion = { kind: "check", id: "organic", label: "물질·약물·다른 의학적 상태로 설명되지 않음", short: "원인 배제", shared: true, fact: "noOrganic" };
const IMPAIRMENT: DsmCheckCriterion = { kind: "check", id: "impairment", label: "임상적으로 의미 있는 고통 또는 기능 손상", short: "기능 손상", shared: true, fact: "impairment" };

const PSYCHOSIS_ITEMS: DsmItem[] = [
  { id: "1", label: "망상", symptoms: ["delusions"] },
  { id: "2", label: "환각", symptoms: ["hallucinations"] },
  { id: "3", label: "와해된 언어 (잦은 탈선, 지리멸렬)", symptoms: ["disorganizedSpeech"] },
  { id: "4", label: "심하게 와해된 행동 또는 긴장증적 행동", symptoms: ["disorganizedBehavior"] },
  { id: "5", label: "음성 증상 (감정 표현 감소, 무의욕)", symptoms: ["negativeSymptoms"] },
];

const PSYCHOSIS_A: DsmCountCriterion = {
  kind: "count",
  id: "A",
  label: "1개월 중 상당 기간 아래 증상 2개 이상 (1–3 중 하나는 필수)",
  items: PSYCHOSIS_ITEMS,
  min: 2,
  requireOneOf: ["1", "2", "3"],
};

const MOOD_RULED_OUT: DsmCheckCriterion = {
  kind: "check",
  id: "mood",
  label: "조현정동장애, 정신병적 양상 동반 우울·양극성 장애 배제 (기분 삽화가 없거나 전체 경과의 짧은 부분에 그침)",
};

const MANIA_B_ITEMS: DsmItem[] = [
  { id: "1", label: "자존감 팽창 또는 과대성", symptoms: ["grandiosity"] },
  { id: "2", label: "수면 욕구 감소 (3시간만 자도 충분하다고 느낌)", symptoms: ["decreasedSleepNeed"] },
  { id: "3", label: "평소보다 말이 많아지거나 계속 말하려는 압박", symptoms: ["pressuredSpeech"] },
  { id: "4", label: "사고의 비약 또는 생각이 질주하는 주관적 경험", symptoms: ["racingThoughts"] },
  { id: "5", label: "주의산만 (보고 또는 관찰)", symptoms: ["distractibility"] },
  { id: "6", label: "목표지향 활동 증가 또는 정신운동 초조", symptoms: ["goalDirected", "psychomotorAgitation"] },
  { id: "7", label: "고통스러운 결과가 따를 수 있는 활동에 지나치게 몰두 (과소비, 성적 무분별, 무모한 투자)", symptoms: ["riskyBehavior"] },
];

const irritableOnly: DsmCountCriterion["minFn"] = (has) =>
  has("irritableMood") && !has("elevatedMood") ? { min: 4, reason: "기분이 과민하기만 하면 4개 필요" } : undefined;

const MOOD_A_ITEMS: DsmItem[] = [
  { id: "elevated", label: "비정상적이고 지속적으로 고양·팽창된 기분", symptoms: ["elevatedMood"] },
  { id: "irritable", label: "비정상적이고 지속적으로 과민한 기분", symptoms: ["irritableMood"] },
];

const MDE_ITEMS: DsmItem[] = [
  { id: "1", label: "거의 매일, 하루 대부분 우울한 기분", symptoms: ["depressedMood"] },
  { id: "2", label: "거의 모든 활동에서 흥미·즐거움의 뚜렷한 저하", symptoms: ["anhedonia"] },
  { id: "3", label: "의미 있는 체중 변화 또는 식욕 감소·증가", symptoms: ["appetiteChange"] },
  { id: "4", label: "거의 매일 불면 또는 과다수면", symptoms: ["insomnia", "hypersomnia"] },
  { id: "5", label: "타인이 관찰할 수 있는 정신운동 초조 또는 지연", symptoms: ["psychomotorAgitation", "psychomotorRetardation"] },
  { id: "6", label: "거의 매일 피로 또는 활력 상실", symptoms: ["fatigue"] },
  { id: "7", label: "무가치감 또는 과도하거나 부적절한 죄책감", symptoms: ["worthlessness"] },
  { id: "8", label: "사고력·집중력 저하 또는 우유부단", symptoms: ["poorConcentration"] },
  { id: "9", label: "반복적인 죽음 생각, 자살 사고·계획·시도", symptoms: ["suicidalThoughts"] },
];

const TRAUMA_EXPOSURE: DsmCheckCriterion = {
  kind: "check",
  id: "A",
  label: "실제 또는 위협적인 죽음·심각한 부상·성폭력에 노출 (직접 경험, 목격, 가까운 사람에게 일어난 일을 알게 됨, 반복적 직업적 노출)",
  fact: "traumaExposure",
};

const DEPRESSION_SCALES = [{ id: "phq9", label: "PHQ-9" }, { id: "hamd", label: "HAM-D" }, { id: "madrs", label: "MADRS" }];
const PSYCHOSIS_SCALES = [{ id: "panss", label: "PANSS" }, { id: "bprs", label: "BPRS" }];

export const DSM_DISORDERS: DsmDisorder[] = [
  // ── 조현병 스펙트럼 및 기타 정신병적 장애 ─────────────────────────
  {
    code: "schizophrenia",
    icd: "F20.9",
    chapter: "psychotic",
    name: "조현병",
    englishName: "Schizophrenia",
    criteria: [
      PSYCHOSIS_A,
      { kind: "check", id: "B", label: "발병 후 상당 기간 직업·대인관계·자기관리 기능이 발병 전보다 뚜렷이 저하" },
      { kind: "duration", id: "C", label: "전구기·잔류기를 포함해 장해의 징후가 6개월 이상 지속 (활성기 1개월 포함)", minDays: 180 },
      { ...MOOD_RULED_OUT, id: "D" },
      { ...ORGANIC, id: "E" },
    ],
    note: "자폐스펙트럼장애나 아동기 발병 의사소통장애 병력이 있으면 뚜렷한 망상이나 환각이 1개월 이상 있어야 추가로 진단합니다.",
    scales: PSYCHOSIS_SCALES,
  },
  {
    code: "schizophreniform",
    icd: "F20.81",
    chapter: "psychotic",
    name: "조현양상장애",
    englishName: "Schizophreniform Disorder",
    criteria: [
      PSYCHOSIS_A,
      { kind: "duration", id: "B", label: "삽화가 1개월 이상 6개월 미만 지속 (회복 전 진단이면 '잠정적'으로 명시)", minDays: 30, maxDays: 180 },
      { ...MOOD_RULED_OUT, id: "C" },
      { ...ORGANIC, id: "D" },
    ],
    note: "조현병과 달리 기능 저하는 필수 기준이 아닙니다.",
    scales: PSYCHOSIS_SCALES,
  },
  {
    code: "brief",
    icd: "F23",
    chapter: "psychotic",
    name: "단기 정신병적 장애",
    englishName: "Brief Psychotic Disorder",
    criteria: [
      {
        kind: "count",
        id: "A",
        label: "아래 증상 1개 이상 (1–3 중 하나는 필수, 문화적으로 허용되는 반응은 제외)",
        items: PSYCHOSIS_ITEMS.slice(0, 4),
        min: 1,
        requireOneOf: ["1", "2", "3"],
      },
      { kind: "duration", id: "B", label: "1일 이상 1개월 미만 지속, 결국 발병 전 기능 수준으로 완전히 회복", minDays: 1, maxDays: 30 },
      { kind: "check", id: "C", label: "정신병적 양상 동반 기분장애나 다른 정신병적 장애로 더 잘 설명되지 않음" },
      { ...ORGANIC, id: "C2" },
    ],
    note: "뚜렷한 스트레스 요인 동반 여부, 산후 4주 이내 발병 여부를 명시합니다.",
    scales: PSYCHOSIS_SCALES,
  },
  {
    code: "schizoaffective",
    icd: "F25.0 / F25.1",
    chapter: "psychotic",
    name: "조현정동장애",
    englishName: "Schizoaffective Disorder",
    criteria: [
      { kind: "check", id: "A", label: "조현병 기준 A와 주요 기분 삽화(주요우울 또는 조증)가 동시에 나타난 중단 없는 기간 (우울 삽화는 우울 기분 필수)" },
      { kind: "check", id: "B", label: "평생 경과 중 주요 기분 삽화 없이 망상이나 환각이 2주 이상 있었음" },
      { kind: "check", id: "C", label: "기분 삽화 기준을 충족하는 증상이 활성기와 잔류기 전체 기간의 대부분 동안 존재" },
      { ...ORGANIC, id: "D" },
    ],
    note: "조증 삽화가 있으면 양극형(F25.0), 주요우울 삽화만 있으면 우울형(F25.1)입니다.",
    scales: PSYCHOSIS_SCALES,
  },
  {
    code: "delusional",
    icd: "F22",
    chapter: "psychotic",
    name: "망상장애",
    englishName: "Delusional Disorder",
    criteria: [
      { kind: "check", id: "A", label: "1개 이상의 망상", symptoms: ["delusions"] },
      { kind: "duration", id: "A2", label: "망상이 1개월 이상 지속", minDays: 30 },
      { kind: "check", id: "B", label: "조현병 기준 A를 충족한 적 없음 (환각은 있더라도 두드러지지 않고 망상 주제와 관련)" },
      { kind: "check", id: "C", label: "망상의 영향을 빼면 기능이 크게 손상되지 않고 행동이 명백히 기이하지 않음" },
      { kind: "check", id: "D", label: "조증·주요우울 삽화가 있었다면 망상 기간에 비해 짧았음" },
      { ...ORGANIC, id: "E", label: "물질·의학적 상태나 신체이형·강박장애 등 다른 정신질환으로 설명되지 않음" },
    ],
    note: "아형: 색정형, 과대형, 질투형, 피해형, 신체형, 혼합형, 명시되지 않는 유형. 기이한 내용 동반 여부를 명시합니다.",
  },
  {
    code: "substancePsychotic",
    icd: "물질별 코드",
    chapter: "psychotic",
    name: "물질/약물치료로 유발된 정신병적 장애",
    englishName: "Substance/Medication-Induced Psychotic Disorder",
    criteria: [
      { kind: "count", id: "A", label: "망상 또는 환각 중 1개 이상", items: PSYCHOSIS_ITEMS.slice(0, 2), min: 1 },
      { kind: "check", id: "B", label: "물질 중독·금단 중이나 직후, 또는 약물 노출·중단 후 발생했고, 그 물질이 이런 증상을 일으킬 수 있음", symptoms: ["alcoholUse", "substanceUse", "withdrawalSigns"] },
      { kind: "check", id: "C", label: "독립적인 정신병적 장애로 더 잘 설명되지 않음 (물질 사용 전 발병, 중단 후 약 1개월 이상 지속, 반복 병력 등이 없음)" },
      { kind: "check", id: "D", label: "섬망 경과 중에만 나타나지 않음" },
      { ...IMPAIRMENT, id: "E" },
    ],
    note: "증상이 임상 양상을 주도하고 별도 치료가 필요할 만큼 심할 때 중독·금단 진단 대신 내립니다. 코드는 물질과 사용장애 동반 여부에 따라 정합니다.",
    scales: [{ id: "ddx", label: "감별진단" }],
  },

  // ── 양극성 및 관련 장애 ─────────────────────────────────────
  {
    code: "bipolar1",
    icd: "F31.x",
    chapter: "bipolar",
    name: "제I형 양극성장애 (조증 삽화)",
    englishName: "Bipolar I Disorder — Manic Episode",
    criteria: [
      { kind: "count", id: "A", label: "비정상적이고 지속적으로 고양·팽창 또는 과민한 기분", items: MOOD_A_ITEMS, min: 1 },
      { kind: "check", id: "A2", label: "비정상적이고 지속적인 활동·에너지 증가가 함께 있음", symptoms: ["increasedEnergy"] },
      { kind: "duration", id: "A3", label: "1주 이상, 거의 매일 하루 대부분 지속 (입원이 필요하면 기간 무관)", minDays: 7 },
      { kind: "count", id: "B", label: "아래 증상 3개 이상이 평소와 뚜렷이 다르게 나타남", items: MANIA_B_ITEMS, min: 3, minFn: irritableOnly },
      { kind: "check", id: "C", label: "현저한 사회적·직업적 기능 손상, 또는 자·타해 방지를 위한 입원 필요, 또는 정신병적 양상 동반" },
      { ...ORGANIC, id: "D" },
      { kind: "check", id: "E", label: "조현정동장애, 조현병, 망상장애 등으로 더 잘 설명되지 않음" },
    ],
    note: "항우울제 치료 중 나타났더라도 치료의 생리적 효과를 넘어 완전한 조증이 지속되면 조증 삽화로 봅니다. 조증 삽화 1회로 진단할 수 있습니다.",
    scales: [{ id: "ymrs", label: "YMRS" }],
  },
  {
    code: "bipolar2",
    icd: "F31.81",
    chapter: "bipolar",
    name: "제II형 양극성장애",
    englishName: "Bipolar II Disorder",
    criteria: [
      { kind: "count", id: "H-A", label: "경조증: 비정상적이고 지속적으로 고양·팽창 또는 과민한 기분", items: MOOD_A_ITEMS, min: 1 },
      { kind: "check", id: "H-A2", label: "경조증: 지속적인 활동·에너지 증가가 함께 있음", symptoms: ["increasedEnergy"] },
      { kind: "duration", id: "H-A3", label: "경조증: 연속 4일 이상, 거의 매일 하루 대부분 지속", minDays: 4 },
      { kind: "count", id: "H-B", label: "경조증: 아래 증상 3개 이상", items: MANIA_B_ITEMS, min: 3, minFn: irritableOnly },
      { kind: "check", id: "H-CD", label: "경조증: 평소와 다른 명확한 기능 변화가 있고 타인이 관찰할 수 있음" },
      { kind: "check", id: "H-E", label: "경조증: 현저한 기능 손상이나 입원이 필요할 만큼 심하지 않고 정신병적 양상이 없음" },
      { kind: "check", id: "MDE", label: "현재 또는 과거에 주요우울 삽화가 1회 이상 있었음" },
      { kind: "check", id: "B", label: "조증 삽화가 있었던 적이 없음" },
      { kind: "check", id: "C", label: "조현정동장애, 조현병, 망상장애 등으로 더 잘 설명되지 않음" },
      { ...IMPAIRMENT, id: "D", label: "우울 증상 또는 우울과 경조증의 잦은 교대로 인한 고통이나 기능 손상" },
      { ...ORGANIC, id: "F" },
    ],
    note: "응급실에서는 현재 삽화가 우울인 경우가 많습니다. 과거 경조증 삽화를 보호자에게 꼭 확인하세요.",
    scales: [{ id: "ymrs", label: "YMRS" }, ...DEPRESSION_SCALES],
  },

  // ── 우울장애 ───────────────────────────────────────────
  {
    code: "mdd",
    icd: "F32.x / F33.x",
    chapter: "depressive",
    name: "주요우울장애",
    englishName: "Major Depressive Disorder",
    criteria: [
      { kind: "count", id: "A", label: "같은 2주 동안 아래 증상 5개 이상 (1 또는 2는 필수), 이전 기능에서 변화", items: MDE_ITEMS, min: 5, requireOneOf: ["1", "2"] },
      { kind: "duration", id: "A-dur", label: "증상이 2주 이상 지속", minDays: 14 },
      { ...IMPAIRMENT, id: "B" },
      { ...ORGANIC, id: "C" },
      { kind: "check", id: "D", label: "조현정동장애로 더 잘 설명되지 않고 조현병·망상장애 등에 겹쳐 나타나지 않음" },
      { kind: "check", id: "E", label: "조증 또는 경조증 삽화가 있었던 적이 없음", fact: "noManiaHistory" },
    ],
    note: "사별 등 중대한 상실에 대한 반응도 비슷해 보일 수 있지만, 정상 반응에 더해 주요우울 삽화가 함께 있는지 신중히 판단합니다. 단일/재발, 심각도, 정신병적 양상에 따라 코드가 정해집니다.",
    scales: DEPRESSION_SCALES,
  },
  {
    code: "pdd",
    icd: "F34.1",
    chapter: "depressive",
    name: "지속성 우울장애",
    englishName: "Persistent Depressive Disorder",
    criteria: [
      { kind: "check", id: "A", label: "우울한 기분이 하루 대부분, 우울하지 않은 날보다 우울한 날이 더 많음", symptoms: ["depressedMood"] },
      { kind: "duration", id: "A-dur", label: "2년 이상 지속 (아동·청소년은 1년)", minDays: 730 },
      {
        kind: "count",
        id: "B",
        label: "우울한 동안 아래 증상 2개 이상",
        items: [
          { id: "1", label: "식욕 저하 또는 과식", symptoms: ["appetiteChange"] },
          { id: "2", label: "불면 또는 과다수면", symptoms: ["insomnia", "hypersomnia"] },
          { id: "3", label: "활력 저하 또는 피로", symptoms: ["fatigue"] },
          { id: "4", label: "낮은 자존감", symptoms: ["worthlessness"] },
          { id: "5", label: "집중력 저하 또는 결정 곤란", symptoms: ["poorConcentration"] },
          { id: "6", label: "절망감", symptoms: ["hopelessness"] },
        ],
        min: 2,
      },
      { kind: "check", id: "C", label: "2년 동안 A·B 증상이 없던 기간이 한 번에 2개월을 넘지 않음" },
      { kind: "check", id: "E", label: "조증 또는 경조증 삽화가 있었던 적이 없음", fact: "noManiaHistory" },
      { kind: "check", id: "F", label: "조현정동장애, 조현병, 망상장애 등으로 더 잘 설명되지 않음" },
      { ...ORGANIC, id: "G", label: "물질이나 의학적 상태(예: 갑상선기능저하증)로 설명되지 않음" },
      { ...IMPAIRMENT, id: "H" },
    ],
    note: "2년 중 주요우울 삽화 기준을 충족한 적이 있으면 주요우울장애도 함께 진단합니다.",
    scales: DEPRESSION_SCALES,
  },

  // ── 불안장애 ───────────────────────────────────────────
  {
    code: "panic",
    icd: "F41.0",
    chapter: "anxiety",
    name: "공황장애",
    englishName: "Panic Disorder",
    criteria: [
      { kind: "check", id: "A", label: "예기치 못한 공황발작이 반복됨 (몇 분 안에 최고조에 이르는 극심한 공포·불편감)", symptoms: ["panicAttacks"] },
      {
        kind: "count",
        id: "A-sx",
        label: "발작 중 아래 증상 4개 이상",
        items: [
          { id: "1", label: "심계항진, 가슴 두근거림, 빈맥" },
          { id: "2", label: "발한" },
          { id: "3", label: "떨림" },
          { id: "4", label: "숨이 가쁘거나 막히는 느낌" },
          { id: "5", label: "질식할 것 같은 느낌" },
          { id: "6", label: "흉통 또는 가슴 불편감" },
          { id: "7", label: "메스꺼움 또는 복부 불편감" },
          { id: "8", label: "어지럽거나 쓰러질 것 같은 느낌" },
          { id: "9", label: "오한 또는 열감" },
          { id: "10", label: "감각 이상 (저림, 따끔거림)" },
          { id: "11", label: "비현실감 또는 이인감", symptoms: ["dissociation"] },
          { id: "12", label: "통제를 잃거나 미칠 것 같은 두려움" },
          { id: "13", label: "죽을 것 같은 두려움" },
        ],
        min: 4,
      },
      { kind: "check", id: "B", label: "발작 후 1개월 이상 추가 발작에 대한 지속적 걱정 또는 회피 등 부적응적 행동 변화" },
      { ...ORGANIC, id: "C", label: "물질이나 의학적 상태(갑상선기능항진증, 심폐질환 등)로 설명되지 않음" },
      { kind: "check", id: "D", label: "사회불안, 특정공포, 강박, PTSD, 분리불안 등에서 특정 단서에만 반응한 발작이 아님" },
    ],
    note: "응급실에서는 흉통·호흡곤란이 동반되므로 심전도와 기본 검사로 심폐 질환을 먼저 배제하세요.",
  },
  {
    code: "agoraphobia",
    icd: "F40.00",
    chapter: "anxiety",
    name: "광장공포증",
    englishName: "Agoraphobia",
    criteria: [
      {
        kind: "count",
        id: "A",
        label: "아래 5가지 상황 중 2개 이상에서 뚜렷한 공포·불안",
        items: [
          { id: "1", label: "대중교통 이용" },
          { id: "2", label: "열린 공간 (주차장, 시장, 다리)" },
          { id: "3", label: "닫힌 공간 (상점, 극장)" },
          { id: "4", label: "줄을 서거나 군중 속에 있음" },
          { id: "5", label: "집 밖에 혼자 있음" },
        ],
        min: 2,
      },
      { kind: "check", id: "B", label: "공황 유사 증상 등이 생겼을 때 탈출하기 어렵거나 도움을 받기 어려울 것이라는 생각 때문에 두려워하거나 피함", symptoms: ["agoraFear"] },
      { kind: "check", id: "CDE", label: "그 상황이 거의 항상 공포를 유발하고, 회피·동반자 필요·극심한 공포 속 견딤이 있으며, 실제 위험에 비해 과도함" },
      { kind: "duration", id: "F", label: "대개 6개월 이상 지속", minDays: 180 },
      { ...IMPAIRMENT, id: "G" },
      { kind: "check", id: "HI", label: "의학적 상태나 다른 정신질환(특정공포, 사회불안, 강박, PTSD 등)으로 더 잘 설명되지 않음" },
    ],
    note: "공황장애와 별개로 진단하며, 두 기준을 모두 충족하면 둘 다 진단합니다.",
  },
  {
    code: "gad",
    icd: "F41.1",
    chapter: "anxiety",
    name: "범불안장애",
    englishName: "Generalized Anxiety Disorder",
    criteria: [
      { kind: "check", id: "A", label: "여러 사건·활동에 대한 과도한 불안과 걱정이 그렇지 않은 날보다 많음", symptoms: ["excessiveWorry"] },
      { kind: "duration", id: "A-dur", label: "6개월 이상 지속", minDays: 180 },
      { kind: "check", id: "B", label: "걱정을 통제하기 어려움" },
      {
        kind: "count",
        id: "C",
        label: "불안·걱정과 함께 아래 증상 3개 이상",
        items: [
          { id: "1", label: "안절부절못함, 긴장되거나 신경이 곤두선 느낌", symptoms: ["restlessness"] },
          { id: "2", label: "쉽게 피로해짐", symptoms: ["fatigue"] },
          { id: "3", label: "집중이 어렵거나 머리가 하얘짐", symptoms: ["poorConcentration"] },
          { id: "4", label: "과민성", symptoms: ["irritableMood"] },
          { id: "5", label: "근육 긴장", symptoms: ["muscleTension"] },
          { id: "6", label: "수면 장해", symptoms: ["insomnia"] },
        ],
        min: 3,
      },
      { ...IMPAIRMENT, id: "D" },
      { ...ORGANIC, id: "E", label: "물질이나 의학적 상태(예: 갑상선기능항진증)로 설명되지 않음" },
      { kind: "check", id: "F", label: "공황, 사회불안, 강박, PTSD, 질병불안, 망상 등 다른 정신질환의 걱정 내용으로 더 잘 설명되지 않음" },
    ],
  },
  {
    code: "social",
    icd: "F40.10",
    chapter: "anxiety",
    name: "사회불안장애",
    englishName: "Social Anxiety Disorder",
    criteria: [
      { kind: "check", id: "A", label: "타인에게 관찰·평가받을 수 있는 사회적 상황에 대한 뚜렷한 공포·불안", symptoms: ["socialFear"] },
      { kind: "check", id: "B", label: "부정적으로 평가받을 방식으로 행동하거나 불안 증상을 보일까 두려워함" },
      { kind: "check", id: "CDE", label: "그 상황이 거의 항상 공포를 유발하고 회피하거나 극심한 공포 속에 견디며, 실제 위협에 비해 과도함" },
      { kind: "duration", id: "F", label: "대개 6개월 이상 지속", minDays: 180 },
      { ...IMPAIRMENT, id: "G" },
      { ...ORGANIC, id: "H" },
      { kind: "check", id: "IJ", label: "공황장애, 신체이형장애, 자폐스펙트럼장애 등으로 더 잘 설명되지 않고, 의학적 상태가 있다면 그와 무관하거나 과도함" },
    ],
    note: "수행 상황(발표 등)에만 국한되면 '수행 시에만'을 명시합니다.",
  },

  // ── 강박 및 관련 장애 ───────────────────────────────────────
  {
    code: "ocd",
    icd: "F42.2",
    chapter: "ocd",
    name: "강박장애",
    englishName: "Obsessive-Compulsive Disorder",
    criteria: [
      {
        kind: "count",
        id: "A",
        label: "강박사고, 강박행동 또는 둘 다 존재",
        items: [
          { id: "obs", label: "강박사고: 침습적이고 원치 않는 생각·충동·심상이 반복되고, 이를 무시·억제하거나 다른 생각·행동으로 중화하려 함", symptoms: ["obsessions"] },
          { id: "comp", label: "강박행동: 강박사고에 대한 반응이나 엄격한 규칙에 따라 반복하는 행동·정신적 행위로, 불안을 줄이려 하지만 현실적으로 연결되지 않거나 과도함", symptoms: ["compulsions"] },
        ],
        min: 1,
      },
      { kind: "check", id: "B", label: "시간을 많이 소모하거나(하루 1시간 이상) 의미 있는 고통·기능 손상을 일으킴", fact: "impairment" },
      { ...ORGANIC, id: "C" },
      { kind: "check", id: "D", label: "범불안, 신체이형, 섭식장애, 질병불안, 우울장애의 죄책 반추, 정신병적 장애의 망상 등으로 더 잘 설명되지 않음" },
    ],
    note: "병식 수준(좋음·보통 / 나쁨 / 병식 없음·망상적 믿음)과 틱 관련 여부를 명시합니다.",
  },

  // ── 외상 및 스트레스 관련 장애 ───────────────────────────────────
  {
    code: "ptsd",
    icd: "F43.10",
    chapter: "trauma",
    name: "외상후 스트레스장애",
    englishName: "Posttraumatic Stress Disorder",
    criteria: [
      TRAUMA_EXPOSURE,
      {
        kind: "count",
        id: "B",
        label: "침습 증상 1개 이상",
        items: [
          { id: "1", label: "반복적·불수의적·침습적인 고통스러운 기억", symptoms: ["intrusiveMemories"] },
          { id: "2", label: "사건과 관련된 고통스러운 꿈의 반복", symptoms: ["nightmares"] },
          { id: "3", label: "사건이 재현되는 것처럼 느끼거나 행동하는 해리 반응 (플래시백)", symptoms: ["flashbacks"] },
          { id: "4", label: "사건을 상징하거나 닮은 단서에 노출될 때 강렬하거나 지속적인 심리적 고통", symptoms: ["cueReactivity"] },
          { id: "5", label: "그런 단서에 대한 뚜렷한 생리적 반응", symptoms: ["cueReactivity"] },
        ],
        min: 1,
      },
      {
        kind: "count",
        id: "C",
        label: "지속적인 회피 1개 이상",
        items: [
          { id: "1", label: "사건 관련 기억·생각·감정을 회피하려 애씀", symptoms: ["traumaAvoidance"] },
          { id: "2", label: "사건을 떠올리게 하는 사람·장소·대화·활동 등 외부 단서를 회피하려 애씀", symptoms: ["traumaAvoidance"] },
        ],
        min: 1,
      },
      {
        kind: "count",
        id: "D",
        label: "인지와 기분의 부정적 변화 2개 이상",
        items: [
          { id: "1", label: "사건의 중요한 부분을 기억하지 못함 (해리성 기억상실)" },
          { id: "2", label: "자신·타인·세상에 대한 지속적이고 과장된 부정적 신념", symptoms: ["negativeCognition"] },
          { id: "3", label: "사건의 원인·결과에 대한 왜곡된 인지로 자신이나 타인을 비난", symptoms: ["negativeCognition"] },
          { id: "4", label: "지속적인 부정적 감정 상태 (공포, 분노, 죄책감, 수치심)" },
          { id: "5", label: "중요한 활동에 대한 흥미·참여의 뚜렷한 감소", symptoms: ["anhedonia"] },
          { id: "6", label: "타인과의 분리감 또는 소외감", symptoms: ["detachment"] },
          { id: "7", label: "긍정적 감정을 지속적으로 느끼지 못함", symptoms: ["detachment"] },
        ],
        min: 2,
      },
      {
        kind: "count",
        id: "E",
        label: "각성과 반응성의 뚜렷한 변화 2개 이상",
        items: [
          { id: "1", label: "자극이 거의 없는데도 과민한 행동, 분노 폭발", symptoms: ["irritableMood"] },
          { id: "2", label: "무모하거나 자기파괴적인 행동" },
          { id: "3", label: "과경계", symptoms: ["hypervigilance"] },
          { id: "4", label: "과장된 놀람 반응", symptoms: ["startle"] },
          { id: "5", label: "집중 곤란", symptoms: ["poorConcentration"] },
          { id: "6", label: "수면 장해", symptoms: ["insomnia"] },
        ],
        min: 2,
      },
      { kind: "duration", id: "F", label: "B–E 증상이 1개월을 넘게 지속", minDays: 30 },
      { ...IMPAIRMENT, id: "G" },
      { ...ORGANIC, id: "H" },
    ],
    note: "이인증·비현실감이 지속되면 '해리 증상 동반', 사건 후 6개월이 지나 기준을 모두 충족하면 '지연되어 표현되는 경우'를 명시합니다. 6세 이하 아동은 별도 기준을 씁니다.",
  },
  {
    code: "asd",
    icd: "F43.0",
    chapter: "trauma",
    name: "급성 스트레스장애",
    englishName: "Acute Stress Disorder",
    criteria: [
      TRAUMA_EXPOSURE,
      {
        kind: "count",
        id: "B",
        label: "침습·부정적 기분·해리·회피·각성 5개 영역에서 9개 이상, 사건 후 시작되거나 악화",
        items: [
          { id: "1", label: "침습적인 고통스러운 기억", symptoms: ["intrusiveMemories"] },
          { id: "2", label: "사건 관련 고통스러운 꿈", symptoms: ["nightmares"] },
          { id: "3", label: "플래시백 등 해리 반응", symptoms: ["flashbacks"] },
          { id: "4", label: "단서 노출 시 강렬한 심리적 고통 또는 생리적 반응", symptoms: ["cueReactivity"] },
          { id: "5", label: "긍정적 감정을 지속적으로 느끼지 못함", symptoms: ["detachment"] },
          { id: "6", label: "자신이나 주변의 현실감 변화 (멍함, 시간이 느려짐)", symptoms: ["dissociation"] },
          { id: "7", label: "사건의 중요한 부분을 기억하지 못함" },
          { id: "8", label: "사건 관련 기억·생각·감정 회피", symptoms: ["traumaAvoidance"] },
          { id: "9", label: "사건을 떠올리게 하는 외부 단서 회피", symptoms: ["traumaAvoidance"] },
          { id: "10", label: "수면 장해", symptoms: ["insomnia"] },
          { id: "11", label: "과민한 행동, 분노 폭발", symptoms: ["irritableMood"] },
          { id: "12", label: "과경계", symptoms: ["hypervigilance"] },
          { id: "13", label: "집중 곤란", symptoms: ["poorConcentration"] },
          { id: "14", label: "과장된 놀람 반응", symptoms: ["startle"] },
        ],
        min: 9,
      },
      { kind: "duration", id: "C", label: "외상 노출 후 3일에서 1개월 사이 지속", minDays: 3, maxDays: 30 },
      { ...IMPAIRMENT, id: "D" },
      { ...ORGANIC, id: "E", label: "물질이나 의학적 상태(경도 외상성 뇌손상 등)로 설명되지 않고 단기 정신병적 장애로 더 잘 설명되지 않음" },
    ],
    note: "1개월이 지나도 지속되면 외상후 스트레스장애 기준으로 다시 평가합니다.",
  },
  {
    code: "adjustment",
    icd: "F43.2x",
    chapter: "trauma",
    name: "적응장애",
    englishName: "Adjustment Disorders",
    criteria: [
      { kind: "check", id: "A", label: "확인 가능한 스트레스 요인 발생 후 3개월 안에 정서적·행동적 증상이 나타남", fact: "stressor" },
      {
        kind: "count",
        id: "B",
        label: "아래 중 1개 이상으로 임상적으로 의미 있음",
        items: [
          { id: "1", label: "스트레스 요인의 강도에 비해 과도한 고통 (사회·문화적 맥락 고려)" },
          { id: "2", label: "사회적·직업적 기능의 의미 있는 손상", fact: "impairment" },
        ],
        min: 1,
      },
      { kind: "check", id: "C", label: "다른 정신질환의 기준을 충족하지 않고 기존 정신질환의 단순한 악화가 아님" },
      { kind: "check", id: "D", label: "정상적인 사별 반응이 아니고 지속성 비탄장애로 더 잘 설명되지 않음" },
      { kind: "check", id: "E", label: "스트레스 요인이나 그 결과가 끝난 뒤 6개월을 넘겨 지속되지 않음" },
    ],
    note: "아형: 우울 기분 동반(F43.21), 불안 동반(F43.22), 불안과 우울 기분 함께 동반(F43.23), 품행 장해 동반(F43.24), 정서·품행 장해 함께 동반(F43.25), 명시되지 않는 경우(F43.20).",
  },

  // ── 물질 관련 장애 (알코올) ────────────────────────────────────
  {
    code: "aud",
    icd: "F10.10 / F10.20",
    chapter: "substance",
    name: "알코올 사용장애",
    englishName: "Alcohol Use Disorder",
    criteria: [
      {
        kind: "count",
        id: "A",
        label: "12개월 안에 아래 문제 중 2개 이상 (2–3개 경도, 4–5개 중등도, 6개 이상 고도)",
        items: [
          { id: "1", label: "의도보다 많은 양을 오랫동안 마심" },
          { id: "2", label: "줄이거나 조절하려는 지속적 욕구 또는 실패한 노력" },
          { id: "3", label: "술을 구하고 마시고 회복하는 데 많은 시간을 씀" },
          { id: "4", label: "갈망 또는 강한 음주 욕구" },
          { id: "5", label: "반복적인 음주로 직장·학교·가정의 주요 역할을 하지 못함" },
          { id: "6", label: "사회적·대인관계 문제가 생기거나 악화되는데도 계속 마심" },
          { id: "7", label: "음주 때문에 중요한 사회·직업·여가 활동을 포기하거나 줄임" },
          { id: "8", label: "신체적으로 위험한 상황에서 반복 음주 (음주운전 등)" },
          { id: "9", label: "음주로 생기거나 악화된 신체·정신 문제를 알면서도 계속 마심" },
          { id: "10", label: "내성: 취하려면 훨씬 많은 양이 필요하거나 같은 양으로 효과가 뚜렷이 줄어듦" },
          { id: "11", label: "금단: 특징적인 금단 증후군이 있거나 이를 피하려고 술(또는 벤조디아제핀)을 마심", symptoms: ["withdrawalSigns"] },
        ],
        min: 2,
      },
    ],
    note: "응급실에서는 CAGE·AUDIT-C로 선별하고, 보호자 정보로 보완하세요. 경도 F10.10, 중등도·고도 F10.20입니다.",
  },
  {
    code: "alcoholIntox",
    icd: "F10.x29",
    chapter: "substance",
    name: "알코올 중독",
    englishName: "Alcohol Intoxication",
    criteria: [
      { kind: "check", id: "A", label: "최근 알코올 섭취", symptoms: ["alcoholUse"] },
      { kind: "check", id: "B", label: "섭취 중이나 직후 임상적으로 의미 있는 문제 행동·심리 변화 (부적절한 성적·공격적 행동, 기분 불안정, 판단력 손상)" },
      {
        kind: "count",
        id: "C",
        label: "섭취 중이나 직후 아래 징후 1개 이상",
        items: [
          { id: "1", label: "불분명한 발음" },
          { id: "2", label: "운동 실조" },
          { id: "3", label: "불안정한 보행" },
          { id: "4", label: "안진" },
          { id: "5", label: "주의력 또는 기억력 손상", symptoms: ["inattention", "memoryImpairment"] },
          { id: "6", label: "혼미 또는 혼수" },
        ],
        min: 1,
      },
      { kind: "check", id: "D", label: "다른 의학적 상태나 다른 물질 중독 등으로 더 잘 설명되지 않음" },
    ],
    note: "사용장애 없음 F10.920, 경도 사용장애 동반 F10.120, 중등도·고도 사용장애 동반 F10.220. 두부 외상·저혈당·다른 약물 동시 복용을 꼭 확인하세요.",
    scales: [{ id: "ddx", label: "감별진단" }],
  },
  {
    code: "alcoholWithdrawal",
    icd: "F10.x30",
    chapter: "substance",
    name: "알코올 금단",
    englishName: "Alcohol Withdrawal",
    criteria: [
      { kind: "check", id: "A", label: "과도하고 오랜 음주를 중단하거나 줄임", symptoms: ["alcoholUse"] },
      {
        kind: "count",
        id: "B",
        label: "중단 후 수 시간–수 일 안에 아래 증상 2개 이상",
        items: [
          { id: "1", label: "자율신경 항진 (발한, 맥박 100회/분 초과)", symptoms: ["withdrawalSigns"] },
          { id: "2", label: "손 떨림 증가" },
          { id: "3", label: "불면", symptoms: ["insomnia"] },
          { id: "4", label: "오심 또는 구토" },
          { id: "5", label: "일시적인 환시·환촉·환청 또는 착각", symptoms: ["hallucinations"] },
          { id: "6", label: "정신운동 초조", symptoms: ["psychomotorAgitation"] },
          { id: "7", label: "불안" },
          { id: "8", label: "전신 강직-간대 발작" },
        ],
        min: 2,
      },
      { ...IMPAIRMENT, id: "C" },
      { kind: "check", id: "D", label: "다른 의학적 상태나 다른 물질의 중독·금단 등으로 더 잘 설명되지 않음" },
    ],
    note: "CIWA-Ar로 중증도를 평가하고, 지남력 장애·의식 변동이 있으면 금단 섬망(진전 섬망)을 의심하세요. 사용장애 없음 F10.930, 경도 동반 F10.130, 중등도·고도 동반 F10.230.",
    scales: [{ id: "ddx", label: "감별진단" }],
  },

  // ── 신경인지장애 ────────────────────────────────────────
  {
    code: "delirium",
    icd: "F05 / 물질별 코드",
    chapter: "neurocognitive",
    name: "섬망",
    englishName: "Delirium",
    criteria: [
      { kind: "check", id: "A", label: "주의력 장해(주의를 집중·유지·전환하는 능력 저하)와 환경 인식 저하", symptoms: ["inattention"] },
      { kind: "check", id: "B", label: "짧은 기간(대개 수 시간–수 일)에 발생해 평소 상태와 달라졌고 하루 중 심각도가 변동", symptoms: ["fluctuation"] },
      { kind: "check", id: "C", label: "추가적인 인지 장해 (기억 결손, 지남력 장애, 언어, 시공간 능력, 지각)", symptoms: ["disorientation", "memoryImpairment", "hallucinations"] },
      { kind: "check", id: "D", label: "기존 신경인지장애로 더 잘 설명되지 않고 혼수처럼 각성 수준이 심하게 떨어진 상태에서 나타나지 않음" },
      { kind: "check", id: "E", label: "병력·진찰·검사에서 의학적 상태, 물질 중독·금단, 독소 노출 또는 여러 원인의 직접적 결과라는 근거가 있음" },
    ],
    note: "섬망은 내과적 응급입니다. 원인을 찾을 때까지 다른 정신과 진단을 보류하고 감별진단 섹션의 선별검사를 진행하세요. 과활동성·저활동성·혼합성 활동 수준을 명시합니다.",
    scales: [{ id: "ddx", label: "감별진단" }],
  },
  {
    code: "majorNcd",
    icd: "F02.x / F03.x",
    chapter: "neurocognitive",
    name: "주요 신경인지장애",
    englishName: "Major Neurocognitive Disorder",
    criteria: [
      { kind: "check", id: "A1", label: "본인·정보제공자·임상가가 인지 기능의 뚜렷한 저하를 우려함 (복합 주의, 실행 기능, 학습과 기억, 언어, 지각-운동, 사회 인지 중 하나 이상)", symptoms: ["cognitiveDecline", "memoryImpairment"] },
      { kind: "check", id: "A2", label: "표준화 신경심리검사나 정량적 임상 평가에서 상당한 인지 수행 손상이 확인됨" },
      { kind: "check", id: "B", label: "인지 결손이 일상생활의 독립성을 방해함 (최소한 청구서 지불, 약 관리 같은 복합 도구적 일상생활에 도움 필요)" },
      { kind: "check", id: "C", label: "섬망 경과 중에만 나타나지 않음" },
      { kind: "check", id: "D", label: "주요우울장애, 조현병 등 다른 정신질환으로 더 잘 설명되지 않음" },
    ],
    note: "원인(알츠하이머병, 혈관성, 루이소체 등)과 심각도, 행동·심리 증상 동반 여부를 명시합니다. 독립성이 유지되면 경도 신경인지장애를 고려하세요.",
  },

  // ── 수면-각성장애 ───────────────────────────────────────
  {
    code: "insomnia",
    icd: "G47.00",
    chapter: "sleep",
    name: "불면장애",
    englishName: "Insomnia Disorder",
    criteria: [
      {
        kind: "count",
        id: "A",
        label: "수면의 양이나 질에 대한 불만이 주호소이며 아래 증상 1개 이상",
        items: [
          { id: "1", label: "잠들기 어려움", symptoms: ["insomnia"] },
          { id: "2", label: "자주 깨거나 깬 후 다시 잠들기 어려움" },
          { id: "3", label: "새벽에 일찍 깨서 다시 잠들지 못함" },
        ],
        min: 1,
      },
      { ...IMPAIRMENT, id: "B" },
      { kind: "check", id: "C", label: "일주일에 3일 이상 발생" },
      { kind: "duration", id: "D", label: "3개월 이상 지속", minDays: 90 },
      { kind: "check", id: "E", label: "잠잘 기회가 충분한데도 발생" },
      { kind: "check", id: "F", label: "기면증, 수면 관련 호흡장애, 일주기 리듬 수면장애 등 다른 수면-각성장애로 더 잘 설명되지 않음" },
      { kind: "check", id: "G", label: "물질(남용 약물, 치료 약물)의 생리적 효과로 인한 것이 아님" },
      { kind: "check", id: "H", label: "동반된 정신질환이나 의학적 상태로 불면 호소가 충분히 설명되지 않음" },
    ],
    note: "1–3개월이면 삽화성, 3개월 이상이면 지속성, 1년에 2회 이상 삽화가 있으면 재발성으로 명시합니다.",
  },
];

/** 기준의 짧은 이름. 공통 기준(원인 배제·기능 손상)은 기준 정의에 들어 있습니다. */
const SHORT_NAMES: Record<string, Record<string, string>> = {
  schizophrenia: { A: "정신병 증상", B: "기능 저하", C: "6개월 지속", D: "기분장애 배제" },
  schizophreniform: { A: "정신병 증상", B: "1–6개월", C: "기분장애 배제" },
  brief: { A: "정신병 증상", B: "1일–1개월", C: "다른 장애 배제" },
  schizoaffective: { A: "기분 삽화 동반", B: "기분 삽화 없는 2주", C: "기분 삽화 대부분" },
  delusional: { A: "망상", A2: "1개월 지속", B: "조현병 A 미충족", C: "기능 유지", D: "기분 삽화 짧음", E: "원인 배제" },
  substancePsychotic: { A: "망상·환각", B: "물질 관련 발생", C: "독립 장애 배제", D: "섬망 배제" },
  bipolar1: { A: "고양·과민 기분", A2: "에너지 증가", A3: "1주 지속", B: "조증 증상", C: "현저한 손상", E: "정신병적 장애 배제" },
  bipolar2: { "H-A": "고양·과민 기분", "H-A2": "에너지 증가", "H-A3": "4일 지속", "H-B": "경조증 증상", "H-CD": "관찰 가능한 변화", "H-E": "심하지 않음", MDE: "우울 삽화", B: "조증 없음", C: "정신병적 장애 배제" },
  mdd: { A: "우울 증상 5개", "A-dur": "2주 지속", D: "정신병적 장애 배제", E: "조증 과거력 없음" },
  pdd: { A: "만성 우울 기분", "A-dur": "2년 지속", B: "동반 증상", C: "2개월 넘는 공백 없음", E: "조증 과거력 없음", F: "정신병적 장애 배제" },
  panic: { A: "반복 공황발작", "A-sx": "발작 증상 4개", B: "1개월 걱정·회피", D: "다른 장애 배제" },
  agoraphobia: { A: "공포 상황 2개", B: "탈출 곤란 걱정", CDE: "회피·과도함", F: "6개월 지속", HI: "다른 장애 배제" },
  gad: { A: "과도한 걱정", "A-dur": "6개월 지속", B: "통제 곤란", C: "동반 증상 3개", F: "다른 장애 배제" },
  social: { A: "사회적 상황 공포", B: "부정적 평가 두려움", CDE: "회피·과도함", F: "6개월 지속", IJ: "다른 장애 배제" },
  ocd: { A: "강박사고·행동", B: "시간 소모·고통", D: "다른 장애 배제" },
  ptsd: { A: "외상 노출", B: "침습", C: "회피", D: "부정적 인지·기분", E: "과각성", F: "1개월 초과" },
  asd: { A: "외상 노출", B: "증상 9개", C: "3일–1개월" },
  adjustment: { A: "3개월 내 스트레스", B: "과도한 고통·손상", C: "다른 장애 아님", D: "사별 반응 아님", E: "6개월 내 소실" },
  aud: { A: "음주 문제 2개" },
  alcoholIntox: { A: "최근 음주", B: "행동·심리 변화", C: "중독 징후", D: "다른 원인 배제" },
  alcoholWithdrawal: { A: "음주 중단", B: "금단 증상 2개", D: "다른 원인 배제" },
  delirium: { A: "주의력 장해", B: "급성·변동", C: "추가 인지 장해", D: "NCD·혼수 배제", E: "원인 근거" },
  majorNcd: { A1: "인지 저하 우려", A2: "검사상 손상", B: "독립성 저하", C: "섬망 배제", D: "다른 장애 배제" },
  insomnia: { A: "수면 불만", C: "주 3일 이상", D: "3개월 지속", E: "수면 기회 충분", F: "수면장애 배제", G: "물질 배제", H: "동반 질환 배제" },
};

for (const disorder of DSM_DISORDERS) {
  const names = SHORT_NAMES[disorder.code] ?? {};
  disorder.criteria = disorder.criteria.map((criterion) =>
    names[criterion.id] ? { ...criterion, short: names[criterion.id] } : criterion);
}
