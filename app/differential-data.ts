// 감별진단: 정신과 증상으로 내원했지만 신경과·내과·감염·약물 원인일 수 있는 질환.
// 요약은 응급정신의학 교과서와 임상 지침에서 공통으로 강조하는 내용을 간추린 것으로,
// 임상 판단을 대신하지 않습니다.

export type DdxSymptom = "psychosis" | "depression" | "mania" | "anxiety" | "delirium" | "personality" | "cognition";

export const DDX_SYMPTOMS: Array<{ key: DdxSymptom; label: string }> = [
  { key: "psychosis", label: "정신증·환각" },
  { key: "depression", label: "우울·무감동" },
  { key: "mania", label: "조증·흥분" },
  { key: "anxiety", label: "불안·공황" },
  { key: "delirium", label: "혼돈·의식변화" },
  { key: "personality", label: "성격·행동 변화" },
  { key: "cognition", label: "인지 저하" },
];

export type DdxCategory = "neuro" | "medical" | "infection" | "substance";

export const DDX_CATEGORIES: Array<{ key: DdxCategory; title: string; subtitle: string }> = [
  { key: "neuro", title: "정신과/신경과", subtitle: "Psychiatry / Neurology" },
  { key: "medical", title: "내과·내분비·대사", subtitle: "Internal medicine" },
  { key: "infection", title: "감염·면역", subtitle: "Infection / Immune" },
  { key: "substance", title: "약물·물질", subtitle: "Drug / Toxic" },
];

export type DdxCondition = {
  code: string;
  category: DdxCategory;
  name: string;
  englishName: string;
  symptoms: DdxSymptom[];
  /** 정신과 질환으로 오인되는 양상 */
  mimics: string;
  /** 감별 포인트 */
  clues: string[];
  /** 권장 검사 */
  workup: string;
  /** 놓치면 위험하거나 즉시 조치가 필요한 경우 */
  caution?: string;
};

export const DDX_CONDITIONS: DdxCondition[] = [
  // ── 신경과 ─────────────────────────────────────────────
  {
    code: "delirium",
    category: "neuro",
    name: "섬망",
    englishName: "Delirium",
    symptoms: ["psychosis", "delirium", "mania", "depression"],
    mimics: "과활동형은 초조·환각·피해망상으로 정신증·조증처럼, 저활동형은 위축·무반응으로 우울증처럼 보입니다.",
    clues: [
      "수 시간~수 일에 걸친 급성 발병, 하루 중 증상 변동(야간 악화)",
      "주의력 저하가 핵심: 월 이름 거꾸로 말하기, 숫자 역순 따라하기 실패",
      "의식 수준 변화, 지남력장애, 수면-각성 주기 붕괴",
      "환청보다 시각 환각·착각이 흔하고 망상은 단편적이고 비체계적",
    ],
    workup: "4AT 또는 CAM, 활력징후·혈당, CBC, 전해질(Na·Ca·Mg), BUN/Cr, LFT, UA, CXR, 약물 목록 검토. 원인 불명 시 뇌영상, EEG(전반적 서파).",
    caution: "섬망은 그 자체가 내과적 응급입니다. 원인을 찾을 때까지 정신과 진단을 보류하세요.",
  },
  {
    code: "epilepsy",
    category: "neuro",
    name: "측두엽 뇌전증 · 비경련성 뇌전증지속상태",
    englishName: "Temporal lobe epilepsy / NCSE",
    symptoms: ["psychosis", "anxiety", "delirium", "personality"],
    mimics: "삽화적 공포·이인감·환각은 공황발작이나 정신증으로, 발작 후 정신증(postictal psychosis)은 급성 정신병으로 오인됩니다.",
    clues: [
      "수십 초~수 분의 정형화된(매번 같은) 삽화, 이후 기억 결손",
      "기시감(déjà vu), 상복부 상승감, 후각·미각 환각",
      "입맛 다시기, 손 만지작거림 같은 자동증",
      "발작 후 정신증은 대개 발작군집 뒤 1~3일 명료기를 거쳐 나타남",
      "NCSE: 설명 안 되는 혼돈·무반응이 지속, 미세한 눈꺼풀·안면 떨림",
    ],
    workup: "EEG(가능하면 장시간·수면박탈), 뇌 MRI(측두엽 내측), 발작 후 10–20분 내 프로락틴.",
    caution: "NCSE가 의심되면 응급 EEG가 필요합니다.",
  },
  {
    code: "ftd",
    category: "neuro",
    name: "행동변이형 전두측두엽치매",
    englishName: "Behavioral-variant frontotemporal dementia",
    symptoms: ["personality", "mania", "depression", "cognition"],
    mimics: "중년의 탈억제는 조증으로, 무감동은 우울증으로, 상동행동은 강박장애로 진단되기 쉽습니다.",
    clues: [
      "주로 45–65세에 정신과 과거력 없이 시작",
      "탈억제, 공감 상실, 무감동, 상동·강박 행동, 식습관 변화(과식, 단 음식 탐닉)",
      "초기에는 기억이 비교적 보존되고 실행기능이 먼저 저하됨",
      "병식이 거의 없고, 기분안정제·항우울제에 반응이 낮음",
    ],
    workup: "신경심리검사(실행기능), 뇌 MRI(전두·측두엽 위축), 필요 시 FDG-PET. 가족력 확인.",
  },
  {
    code: "dlb",
    category: "neuro",
    name: "루이소체 치매 · 파킨슨병 정신증",
    englishName: "Dementia with Lewy bodies / Parkinson disease psychosis",
    symptoms: ["psychosis", "cognition", "delirium"],
    mimics: "생생하고 반복되는 시각 환각 때문에 노년기 조현병이나 망상장애로 오인됩니다.",
    clues: [
      "사람·동물이 보이는 정교한 시각 환각, 대체로 병식이 일부 있음",
      "주의력·각성이 날마다 크게 변동함",
      "파킨슨증(서동, 경직, 보행장애), REM 수면행동장애(꿈 행동화)",
      "항정신병약에 심한 과민반응(경직 악화, 의식저하)",
    ],
    workup: "신경학적 진찰, 신경심리검사, 뇌 MRI, 필요 시 도파민 운반체 영상(DaT-SPECT).",
    caution: "고역가 항정신병약(할로페리돌 등)은 피하세요. 심한 악화나 NMS 위험이 있습니다.",
  },
  {
    code: "structural",
    category: "neuro",
    name: "뇌졸중 · 뇌종양 · 경막하혈종",
    englishName: "Stroke / Brain tumor / Subdural hematoma",
    symptoms: ["personality", "depression", "psychosis", "delirium", "cognition"],
    mimics: "전두엽 병변은 성격변화·무감동으로, 베르니케 실어증은 지리멸렬한 사고장애로, 우측 두정엽 병변은 섬망·무관심으로 보입니다.",
    clues: [
      "갑작스러운 발병(뇌졸중) 또는 수 주~수 개월에 걸친 진행(종양·만성 경막하혈종)",
      "국소 신경학적 징후: 편마비, 시야결손, 실어증, 무시증후군",
      "새로운 두통, 아침 구토, 유두부종",
      "고령, 항응고제 복용, 음주, 낙상·두부외상 병력",
      "실어증 환자는 말이 유창해도 이해·따라말하기·이름대기가 안 됨",
    ],
    workup: "신경학적 진찰, 뇌 CT(급성·출혈), 뇌 MRI(종양·소경색).",
    caution: "국소 신경학적 징후가 새로 생겼다면 즉시 뇌졸중 경로로 평가하세요.",
  },
  {
    code: "huntington",
    category: "neuro",
    name: "헌팅턴병",
    englishName: "Huntington disease",
    symptoms: ["depression", "personality", "psychosis", "cognition"],
    mimics: "운동 증상보다 우울·과민·충동성·정신증이 수 년 먼저 나타날 수 있습니다.",
    clues: [
      "상염색체 우성 가족력(가족 중 무도증·치매·자살)",
      "불수의적 무도운동, 안절부절못함, 단속안구운동 이상",
      "실행기능 저하, 자살 위험이 높음",
    ],
    workup: "가족력 청취, 신경학적 진찰, 뇌 MRI(미상핵 위축), 유전상담 후 유전자 검사(CAG 반복).",
  },

  // ── 내과·내분비·대사 ────────────────────────────────────
  {
    code: "hyperthyroid",
    category: "medical",
    name: "갑상선기능항진증",
    englishName: "Hyperthyroidism",
    symptoms: ["anxiety", "mania", "depression"],
    mimics: "불안·초조·불면·정서불안정은 범불안장애, 공황장애, 조증으로 보입니다. 고령에서는 무감동형으로 우울증처럼 보이기도 합니다.",
    clues: [
      "빈맥·심방세동, 손 떨림, 열 불내성, 발한, 체중감소에도 식욕 증가",
      "갑상선종, 안구돌출(그레이브스병), 잦은 배변",
      "정신과 증상이 신체 증상과 함께 시작됨",
    ],
    workup: "TSH, free T4(필요 시 T3), ECG.",
    caution: "고열·빈맥·혼돈이 동반되면 갑상선 폭풍을 의심하세요.",
  },
  {
    code: "hypothyroid",
    category: "medical",
    name: "갑상선기능저하증",
    englishName: "Hypothyroidism",
    symptoms: ["depression", "cognition", "psychosis"],
    mimics: "피로·정신운동지연·집중력 저하로 우울증처럼 보이며, 심하면 정신증(myxedema madness)이 나타납니다.",
    clues: [
      "추위 불내성, 체중 증가, 변비, 건조한 피부, 탈모, 쉰 목소리",
      "서맥, 건반사 이완기 지연, 부종",
      "리튬·아미오다론 복용, 갑상선 수술·방사성요오드 치료력",
    ],
    workup: "TSH, free T4, 지질, CK.",
  },
  {
    code: "glucose",
    category: "medical",
    name: "저혈당",
    englishName: "Hypoglycemia",
    symptoms: ["anxiety", "delirium", "personality"],
    mimics: "삽화적 불안·떨림·두근거림은 공황발작으로, 혼돈·공격행동은 해리나 행동장애로 오인됩니다.",
    clues: [
      "인슐린·설포닐요소제 사용, 공복·운동·음주 후 발생",
      "발한, 떨림, 배고픔, 빈맥이 함께 나타남",
      "Whipple 3징후: 증상 + 저혈당 확인 + 포도당 투여 후 호전",
    ],
    workup: "즉시 현장 혈당(POCT). 비당뇨인의 반복 저혈당은 인슐린·C-펩타이드 동시 측정.",
    caution: "혼돈·이상행동 환자는 모두 혈당부터 확인하세요.",
  },
  {
    code: "electrolyte",
    category: "medical",
    name: "전해질 이상 (저나트륨·고칼슘혈증)",
    englishName: "Hyponatremia / Hypercalcemia",
    symptoms: ["delirium", "depression", "cognition", "psychosis"],
    mimics: "저나트륨혈증은 혼돈·기면·정신증 악화로, 고칼슘혈증은 무감동·피로·우울로 보입니다.",
    clues: [
      "저Na: 심인성 다음(조현병), SIADH(SSRI·카바마제핀·옥스카바제핀), 이뇨제, 고령",
      "저Na가 급속히 진행하면 두통·구토·경련",
      "고Ca: 변비, 다뇨, 신결석, 복통(“stones, bones, groans, moans”)",
      "고Ca 원인: 부갑상선기능항진증, 악성종양, 리튬",
    ],
    workup: "전해질, 이온화 칼슘 또는 알부민 보정 칼슘, 혈청·소변 삼투압, PTH.",
    caution: "저나트륨혈증은 너무 빨리 교정하면 삼투성 탈수초증후군이 생길 수 있습니다.",
  },
  {
    code: "adrenal",
    category: "medical",
    name: "쿠싱증후군 · 부신기능저하증",
    englishName: "Cushing syndrome / Adrenal insufficiency",
    symptoms: ["depression", "mania", "psychosis", "anxiety"],
    mimics: "코르티솔 과잉은 우울·불안·불면·조증·정신증으로, 부신기능저하는 피로·무감동·우울로 보입니다.",
    clues: [
      "쿠싱: 중심성 비만, 월상안, 자색 선조, 근위부 근력저하, 고혈압·고혈당 (외인성 스테로이드가 가장 흔함)",
      "애디슨: 체중감소, 기립성 저혈압, 피부·점막 색소침착, 소금 갈망",
      "애디슨: 저Na·고K, 저혈당",
    ],
    workup: "아침 코르티솔·ACTH. 쿠싱 의심 시 저용량 덱사메타손 억제검사 또는 24시간 소변 코르티솔.",
    caution: "저혈압·쇼크가 동반된 부신위기는 검사를 기다리지 말고 스테로이드를 투여하세요.",
  },
  {
    code: "hepatic",
    category: "medical",
    name: "간성뇌증",
    englishName: "Hepatic encephalopathy",
    symptoms: ["delirium", "personality", "depression", "cognition"],
    mimics: "초기의 수면 역전·성격변화·무감동은 우울증으로, 진행하면 섬망으로 보입니다.",
    clues: [
      "간경변·음주력, 황달, 복수, 거미혈관종",
      "고정자세 불능(asterixis, 손목 퍼덕임)",
      "위장관 출혈, 감염, 변비, 진정제 사용으로 유발",
    ],
    workup: "LFT, 암모니아(정상이라도 배제는 못 함), PT/INR, CBC, 전해질, 복부 초음파.",
    caution: "벤조디아제핀 투여는 뇌증을 악화시킵니다.",
  },
  {
    code: "uremia",
    category: "medical",
    name: "요독증 · 신부전",
    englishName: "Uremic encephalopathy",
    symptoms: ["delirium", "cognition", "depression"],
    mimics: "피로·집중력 저하·무감동은 우울증으로, 진행하면 혼돈·환각으로 보입니다.",
    clues: [
      "만성 신질환·투석 병력, 소변량 감소, 부종",
      "근간대경련, 고정자세 불능, 가려움",
      "신장으로 배설되는 약물(리튬, 가바펜틴 등)의 축적",
    ],
    workup: "BUN, Cr, 전해질, 정맥혈 가스(산증), CBC.",
  },
  {
    code: "nutrition",
    category: "medical",
    name: "베르니케 뇌병증 · 비타민 B12 결핍",
    englishName: "Wernicke encephalopathy / Vitamin B12 deficiency",
    symptoms: ["delirium", "cognition", "depression", "psychosis"],
    mimics: "베르니케는 알코올 중독·금단의 혼돈으로 지나치기 쉽고, B12 결핍은 우울·정신증·치매로 보입니다.",
    clues: [
      "베르니케: 혼돈 + 안구운동장애(안진, 외전마비) + 보행실조. 세 징후가 모두 있는 경우는 소수",
      "위험인자: 만성 음주, 영양불량, 반복 구토(입덧·섭식장애), 비만수술",
      "B12: 말초신경병증, 고유감각·진동감각 저하, 대구성 빈혈(없을 수도 있음)",
      "B12 위험인자: 채식, 위절제술, 메트포르민, PPI 장기 복용",
    ],
    workup: "베르니케는 임상 진단입니다. B12, 엽산, 필요 시 호모시스테인·메틸말론산, CBC.",
    caution: "베르니케가 의심되면 포도당 투여 전에 고용량 티아민을 정맥 투여하세요.",
  },
  {
    code: "wilson",
    category: "medical",
    name: "윌슨병",
    englishName: "Wilson disease",
    symptoms: ["personality", "psychosis", "depression", "mania"],
    mimics: "청소년·젊은 성인의 성격변화, 충동성, 우울, 정신증으로 먼저 나타날 수 있습니다.",
    clues: [
      "대개 40세 이전, 설명 안 되는 간기능 이상·간염",
      "진전(날갯짓 진전), 구음장애, 근긴장이상, 침흘림",
      "각막의 Kayser–Fleischer 고리",
    ],
    workup: "세룰로플라스민, 24시간 소변 구리, 세극등 검사, LFT, 뇌 MRI.",
  },
  {
    code: "cardiopulmonary",
    category: "medical",
    name: "심폐질환 (부정맥·폐색전증·저산소증)",
    englishName: "Arrhythmia / Pulmonary embolism / Hypoxia",
    symptoms: ["anxiety", "delirium"],
    mimics: "두근거림·호흡곤란·흉부 불편감·죽을 것 같은 공포는 공황발작으로 오인됩니다.",
    clues: [
      "첫 발작이 40세 이후, 운동 시 유발, 실신 동반",
      "SpO₂ 저하, 일측 다리 부종, 최근 수술·장기 부동(폐색전증)",
      "갑자기 시작해 갑자기 끝나는 규칙적 빈맥(발작성 상심실성 빈맥)",
      "COPD 환자의 고탄산혈증은 두통·기면·혼돈",
    ],
    workup: "ECG, SpO₂, 동맥혈 가스, 트로포닌, D-dimer 또는 CT 폐동맥 조영술, 필요 시 홀터.",
  },
  {
    code: "pheo",
    category: "medical",
    name: "갈색세포종",
    englishName: "Pheochromocytoma",
    symptoms: ["anxiety"],
    mimics: "삽화적 두근거림·발한·불안이 공황장애와 매우 비슷합니다.",
    clues: [
      "두통 + 발한 + 빈맥의 3징후, 발작 중 심한 고혈압",
      "평소 조절 안 되는 고혈압, 젊은 나이의 고혈압",
      "자세 변화·배 압박·특정 약물로 유발",
    ],
    workup: "혈장 유리 메타네프린 또는 24시간 소변 메타네프린.",
  },

  // ── 감염·면역 ───────────────────────────────────────────
  {
    code: "nmdar",
    category: "infection",
    name: "자가면역 뇌염 (항NMDA 수용체 뇌염)",
    englishName: "Anti-NMDA receptor encephalitis",
    symptoms: ["psychosis", "mania", "anxiety", "delirium"],
    mimics: "젊은 환자의 첫 급성 정신증·조증·긴장증으로 정신과에 먼저 오는 경우가 많습니다.",
    clues: [
      "주로 젊은 여성과 소아. 발열·두통 같은 바이러스성 전구증상 후 수 일~수 주 안에 정신증",
      "이어서 경련, 구강·안면 이상운동, 자율신경 불안정, 의식저하, 저환기",
      "긴장증, 말이 줄어듦(함구), 단기기억 장애",
      "항정신병약에 심한 부작용(NMS 유사 반응)",
      "난소 기형종 동반 가능",
    ],
    workup: "뇌척수액 검사(세포 증가, 항NMDAR 항체: 혈청보다 뇌척수액이 민감), EEG(extreme delta brush), 뇌 MRI(정상일 수 있음), 골반 초음파·MRI.",
    caution: "첫 정신증에 경련·이상운동·의식변화가 하나라도 있으면 신경과와 함께 평가하세요.",
  },
  {
    code: "cns-infection",
    category: "infection",
    name: "뇌수막염 · 바이러스성 뇌염 (HSV)",
    englishName: "Meningitis / HSV encephalitis",
    symptoms: ["delirium", "psychosis", "personality"],
    mimics: "HSV 뇌염은 측두엽을 침범해 성격변화·환각·이상행동으로 시작할 수 있습니다.",
    clues: [
      "발열, 두통, 경부강직, 광과민",
      "의식변화, 경련, 실어증, 후각 환각",
      "면역저하 환자는 발열·수막자극징후가 뚜렷하지 않을 수 있음",
    ],
    workup: "혈액배양, 뇌척수액 검사(HSV PCR 포함), 뇌 MRI(측두엽), EEG.",
    caution: "의심되면 검사 결과를 기다리지 말고 아시클로버·경험적 항생제를 시작하세요.",
  },
  {
    code: "systemic-infection",
    category: "infection",
    name: "전신 감염 · 패혈증",
    englishName: "Systemic infection / Sepsis",
    symptoms: ["delirium", "depression", "psychosis"],
    mimics: "노인·치매 환자에서는 요로감염·폐렴이 발열 없이 갑작스러운 혼돈·초조·위축으로만 나타납니다.",
    clues: [
      "발열 또는 저체온, 빈맥, 빈호흡, 저혈압",
      "배뇨 증상, 기침·가래, 피부 연조직 감염",
      "고령·치매·면역저하 환자의 급격한 행동 변화",
    ],
    workup: "CBC, CRP, 젖산, UA·소변배양, CXR, 혈액배양.",
  },
  {
    code: "hiv-syphilis",
    category: "infection",
    name: "HIV 관련 신경인지장애 · 신경매독",
    englishName: "HIV-associated neurocognitive disorder / Neurosyphilis",
    symptoms: ["cognition", "depression", "mania", "psychosis", "personality"],
    mimics: "무감동·인지저하는 우울증이나 치매로, 진행마비(general paresis)는 과대망상을 동반한 조증·정신증으로 보입니다.",
    clues: [
      "성매개 감염 위험 행동, 정맥주사 약물 사용력",
      "Argyll Robertson 동공(조절반사는 있으나 대광반사 소실)",
      "기회감염, 체중감소, 림프절병증",
    ],
    workup: "HIV 항원·항체 검사, RPR/VDRL + 트레포네마 검사(TPHA·FTA-ABS), 양성 시 뇌척수액 검사.",
  },
  {
    code: "sle",
    category: "infection",
    name: "신경정신 루푸스",
    englishName: "Neuropsychiatric SLE",
    symptoms: ["psychosis", "depression", "cognition", "delirium"],
    mimics: "젊은 여성의 우울·정신증·인지장애로 나타납니다. 스테로이드 치료 중이면 약물 유발 정신증과 구별이 어렵습니다.",
    clues: [
      "관절통, 협부 발진, 광과민, 구강궤양, 탈모",
      "단백뇨·혈뇨, 혈구감소, 장막염",
      "경련, 뇌졸중 등 다른 신경학적 증상",
    ],
    workup: "ANA, anti-dsDNA, 보체(C3·C4), CBC, UA, 항인지질항체, 필요 시 뇌 MRI·뇌척수액 검사.",
  },

  // ── 약물·물질 ───────────────────────────────────────────
  {
    code: "alcohol-withdrawal",
    category: "substance",
    name: "알코올 금단 · 진전섬망",
    englishName: "Alcohol withdrawal / Delirium tremens",
    symptoms: ["anxiety", "psychosis", "delirium"],
    mimics: "금단의 불안·불면은 불안장애로, 환시·환촉·초조는 급성 정신증으로 오인됩니다.",
    clues: [
      "마지막 음주 후 6–24시간: 떨림, 발한, 불안, 빈맥",
      "12–48시간: 금단 경련 / 12–24시간: 알코올성 환각증(의식은 명료)",
      "48–96시간: 진전섬망(혼돈, 환시·환촉, 고열, 자율신경 항진)",
      "입원·수술·사고로 갑자기 음주가 중단된 경우",
    ],
    workup: "CIWA-Ar, 혈중 알코올 농도, 전해질·Mg·인, 혈당, LFT, CBC.",
    caution: "진전섬망은 치명적일 수 있습니다. 포도당 투여 전 티아민을 투여하세요.",
  },
  {
    code: "sedative-withdrawal",
    category: "substance",
    name: "벤조디아제핀·진정제 금단",
    englishName: "Benzodiazepine / Sedative withdrawal",
    symptoms: ["anxiety", "delirium", "psychosis"],
    mimics: "반동 불안·불면·지각과민이 기존 불안장애의 악화로 보입니다.",
    clues: [
      "장기 복용 후 갑작스러운 중단·감량, 입원 후 처방 누락",
      "떨림, 빛·소리에 대한 과민, 이인감, 근육 경련",
      "단기 작용 약물(알프라졸람 등)은 1–2일, 장기 작용 약물은 수 일 뒤 시작",
    ],
    workup: "복용 약물·용량·마지막 복용 시점 확인, 처방 이력 조회, 소변 약물 선별검사.",
    caution: "경련과 섬망 위험이 있으므로 급히 끊지 말고 단계적으로 감량하세요.",
  },
  {
    code: "stimulant",
    category: "substance",
    name: "자극제·환각제·대마 중독",
    englishName: "Stimulant / Hallucinogen / Cannabinoid intoxication",
    symptoms: ["psychosis", "mania", "anxiety"],
    mimics: "메스암페타민 정신증은 편집성 조현병과, 자극제 중독은 조증과 구별하기 어렵습니다.",
    clues: [
      "산동, 빈맥, 고혈압, 발한, 고체온(자극제)",
      "환촉(벌레가 기어가는 느낌), 피부 긁은 상처, 이갈이",
      "증상이 수 일 안에 빠르게 좋아지는 경과(메스암페타민은 길어질 수 있음)",
      "합성 대마·신종 물질은 소변 선별검사에서 음성일 수 있음",
    ],
    workup: "소변 약물 선별검사(위음성·위양성 고려), CK, ECG, 전해질, 체온.",
    caution: "고체온·횡문근융해·급성 관상동맥증후군을 확인하세요.",
  },
  {
    code: "anticholinergic",
    category: "substance",
    name: "항콜린성 중독",
    englishName: "Anticholinergic toxicity",
    symptoms: ["delirium", "psychosis"],
    mimics: "환시·허공 잡기·지리멸렬한 말이 급성 정신증처럼 보입니다.",
    clues: [
      "체온 상승, 피부 건조·홍조, 산동, 빈맥, 요정체, 장음 감소",
      "항히스타민제, 삼환계 항우울제, 항파킨슨제(벤즈트로핀 등), 일부 항정신병약 복용",
      "여러 약물 병용 노인, 과량 복용 시도",
    ],
    workup: "약물력·잔여 약 확인, ECG(QRS·QTc), 방광 스캔, 체온.",
    caution: "삼환계 항우울제 과량은 QRS 확장·부정맥으로 치명적일 수 있습니다.",
  },
  {
    code: "serotonin-nms",
    category: "substance",
    name: "세로토닌 증후군 · 신경이완제 악성증후군",
    englishName: "Serotonin syndrome / Neuroleptic malignant syndrome",
    symptoms: ["delirium", "anxiety", "mania"],
    mimics: "초조·혼돈·안절부절이 정신과 증상의 악화로 보여 약을 더 쓰게 되는 위험이 있습니다.",
    clues: [
      "세로토닌: 세로토닌 약물 추가·증량 후 수 시간 안에 시작. 진전, 간대경련(특히 하지), 과반사, 설사, 산동",
      "NMS: 항정신병약 시작·증량·주사 후 수 일에 걸쳐 진행. 납관 경직, 고열, 의식변화, 자율신경 불안정",
      "NMS는 CK가 크게 오르고, 반사와 간대경련은 세로토닌 증후군보다 덜 뚜렷함",
    ],
    workup: "체온, CK, CBC, 전해질, 신기능, LFT, 소변 미오글로빈, 약물 변경 이력.",
    caution: "의심되는 원인 약물을 즉시 중단하고 내과적 집중 치료를 고려하세요.",
  },
  {
    code: "iatrogenic",
    category: "substance",
    name: "약물 유발 정신증상",
    englishName: "Medication-induced psychiatric symptoms",
    symptoms: ["mania", "psychosis", "depression", "anxiety", "personality"],
    mimics: "새로 시작한 약물이 조증·정신증·우울·불안·충동성을 일으켜 일차성 정신질환으로 보입니다.",
    clues: [
      "코르티코스테로이드: 용량 의존(프레드니솔론 40 mg/일 이상에서 흔함), 수 일 안에 조증·정신증·우울",
      "도파민 작용제·레보도파: 환각, 충동조절장애(도박·과소비·성욕항진)",
      "레비티라세탐: 과민·공격성·우울 / 인터페론: 우울·자살사고",
      "이소니아지드, 메플로퀸, 졸피뎀(복합수면행동), 오피오이드, 항콜린제",
      "증상이 약물 시작·증량 시점과 맞아떨어짐",
    ],
    workup: "최근 처방·일반의약품·건강기능식품 포함 전체 약물 목록, 시작·변경 시점 정리.",
  },
  {
    code: "lithium",
    category: "substance",
    name: "리튬 독성",
    englishName: "Lithium toxicity",
    symptoms: ["delirium", "cognition"],
    mimics: "혼돈·무감동·운동 둔화가 우울 삽화나 정신증 악화로 보입니다.",
    clues: [
      "굵은 진전, 구음장애, 실조, 근간대경련, 구토·설사",
      "탈수, NSAIDs·ACE 억제제·ARB·티아지드 이뇨제 병용, 신기능 저하",
      "고령은 치료 범위 농도에서도 독성 증상이 나타날 수 있음",
    ],
    workup: "혈중 리튬 농도(마지막 복용 12시간 후), BUN/Cr, 전해질, TSH, Ca, ECG.",
    caution: "중증이면 혈액투석이 필요할 수 있습니다.",
  },
  {
    code: "co",
    category: "substance",
    name: "일산화탄소 중독",
    englishName: "Carbon monoxide poisoning",
    symptoms: ["delirium", "cognition", "personality", "depression"],
    mimics: "급성기 두통·혼돈, 그리고 수 주 뒤 지연성 인지·성격 변화가 우울증이나 치매로 보입니다.",
    clues: [
      "번개탄·연탄 자살시도, 밀폐 공간 난방, 함께 있던 사람도 두통·구역",
      "지연성 신경정신 후유증: 회복 2–40일 뒤 인지저하, 무감동, 파킨슨증, 요실금",
      "일반 맥박산소측정기는 정상으로 나옴",
    ],
    workup: "COHb(동맥·정맥혈 가스 측정기), ECG, 트로포닌, CK. 고압산소치료 적응 평가.",
    caution: "번개탄 자살시도는 COHb와 함께 추적 관찰 계획을 세우세요.",
  },
];

export type DdxFlag = { key: string; label: string; detail: string };

// 의학적(기질적) 원인을 시사하는 소견
export const DDX_RED_FLAGS: DdxFlag[] = [
  { key: "lateOnset", label: "40세 이후 첫 정신과 증상", detail: "과거 정신과 병력 없이 중년 이후 처음 발병" },
  { key: "acuteOnset", label: "급성 발병", detail: "수 시간~수 일 사이에 갑자기 시작되거나 급격히 변함" },
  { key: "consciousness", label: "의식·주의력 변화", detail: "의식 수준 변동, 지남력장애, 주의력 저하" },
  { key: "nonAuditory", label: "청각 외 환각", detail: "시각·후각·촉각·미각 환각" },
  { key: "neuroSigns", label: "신경학적 이상", detail: "국소 신경학적 징후, 경련, 새로운 두통, 보행·운동 이상" },
  { key: "vitals", label: "활력징후 이상", detail: "발열, 빈맥, 고혈압·저혈압, 저산소증" },
  { key: "headInjury", label: "최근 두부외상·낙상", detail: "특히 고령이나 항응고제 복용 중" },
  { key: "drugChange", label: "약물·물질 변화", detail: "새 약물 시작·증량·중단, 음주·약물 사용 또는 중단" },
  { key: "medicalIllness", label: "동반 신체질환", detail: "당뇨, 간·신장질환, 암, HIV, 면역억제, 자가면역질환" },
  { key: "cognitiveDecline", label: "인지 저하 동반", detail: "기억·실행기능 저하가 정서·정신병 증상과 함께 있음" },
  { key: "atypicalCourse", label: "비전형적 경과·치료 반응", detail: "표준 치료 불응, 항정신병약에 심한 부작용" },
];

// 기본 선별검사
export const DDX_WORKUP: Array<{ key: string; label: string }> = [
  { key: "vitals", label: "활력징후·SpO₂" },
  { key: "glucose", label: "혈당(POCT)" },
  { key: "cbc", label: "CBC" },
  { key: "electrolytes", label: "전해질·Ca·Mg" },
  { key: "renal", label: "BUN/Cr" },
  { key: "lft", label: "LFT" },
  { key: "tft", label: "TSH·free T4" },
  { key: "ua", label: "소변검사" },
  { key: "uds", label: "소변 약물 선별" },
  { key: "alcohol", label: "혈중 알코올" },
  { key: "ecg", label: "ECG" },
  { key: "neuroExam", label: "신경학적 진찰" },
  { key: "b12", label: "B12·엽산" },
  { key: "infection", label: "HIV·RPR" },
  { key: "ammonia", label: "암모니아" },
  { key: "imaging", label: "뇌 CT/MRI" },
  { key: "eeg", label: "EEG" },
  { key: "lp", label: "뇌척수액 검사" },
];
