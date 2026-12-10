// MSE 학습 노트와 비교 카드
// 출처: Femi Oyebode, 『마음의 증상과 징후』(Sims' Symptoms in the Mind, 5판, 김용식·김임열·정성훈 역).
// 앱이 공개 배포되므로 원문을 옮기지 않고 임상 교육용으로 풀어 쓴 요약이며, 장 번호만 출처로 남깁니다.
// 키는 page.tsx MSE_SECTIONS의 option.label과 같아야 합니다.

export type MseNote = {
  /** 2–3문장으로 풀어 쓴 정의 */
  definition: string;
  /** 헷갈리는 소견과 구별하는 요점 */
  distinguish: string;
  /** 면담에서 확인할 때 쓸 수 있는 질문이나 관찰 요령 */
  probe: string;
  /** 자주 보이는 임상 상황 */
  seenIn: string;
  /** Sims 장 번호 */
  source: string;
};

export const MSE_NOTES: Record<string, MseNote> = {
  // 사고 형태 (Sims 9·10장)
  "Flight of ideas / Rapid thinking": {
    definition: "생각이 빠르게 떠오르고, 한 생각에서 다음 생각으로 넘어가는 연결이 말소리·말장난·주변 자극 같은 우연한 연상에 끌려갑니다. 연결 고리 자체는 듣는 사람이 따라갈 수 있지만, 처음 말하려던 목표에는 도달하지 못합니다.",
    distinguish: "연상 이완과 달리 생각과 생각 사이의 고리가 보입니다. 우원 사고와 달리 결국 질문의 답으로 돌아오지 않습니다. 대개 압출 언어, 주의산만과 함께 나타납니다.",
    probe: "환자가 말을 이어가게 두고, 각 문장이 앞 문장과 어떤 단어·소리·주변 자극으로 이어졌는지 적어 봅니다. “생각이 너무 빨리 떠올라서 말이 따라가지 못하나요?”",
    seenIn: "조증·경조증 삽화, 혼재성 삽화. 자극제 중독에서도 보일 수 있습니다.",
    source: "Sims 9장",
  },
  "Slow / Hesitant thinking": {
    definition: "생각이 떠오르는 속도와 양이 줄어 대답이 늦고 짧아집니다. 환자는 생각이 무겁거나 머리가 텅 빈 것 같다고 표현하기도 합니다.",
    distinguish: "사고 차단은 흐름이 갑자기 끊기는 것이고, 사고 지체는 전체가 고르게 느린 것입니다. 의식 저하나 진정 약물 효과와도 구별해야 합니다.",
    probe: "질문 후 대답이 시작되기까지의 시간과 대답 길이를 관찰합니다. “생각하는 게 예전보다 느려진 느낌이 있나요?”",
    seenIn: "우울 삽화(특히 멜랑콜리아 양상), 긴장증, 갑상선기능저하증 등 기질적 원인.",
    source: "Sims 9장",
  },
  "Loose association": {
    definition: "생각과 생각 사이의 논리적 연결이 느슨해져, 문장 하나하나는 문법적이어도 전체 흐름을 따라갈 수 없습니다. 이어지던 생각과 무관한 생각이 갑자기 끼어드는 탈선이 대표적이며, 환자 본인도 그 연결을 설명하지 못합니다.",
    distinguish: "사고 비약은 연상의 고리가 보이고, 연상 이완은 고리 자체가 보이지 않습니다. 더 심해져 문장 안에서도 단어가 흩어지면 말비빔(word salad)입니다.",
    probe: "“방금 그 두 이야기는 어떻게 이어지나요?”라고 물어 환자가 연결을 설명할 수 있는지 봅니다.",
    seenIn: "조현병 스펙트럼 장애에서 특징적입니다. 심한 조증이나 섬망에서도 보일 수 있습니다.",
    source: "Sims 9장",
  },
  Tangential: {
    definition: "질문과 관련된 이야기로 시작하지만 점점 비스듬히 벗어나, 끝내 질문의 답에 도달하지 않습니다.",
    distinguish: "우원 사고는 돌아가더라도 결국 답에 도달합니다. 사고 비약은 속도가 빠르고 연상 전환이 잦습니다. 연상 이완은 문장 사이 연결 자체가 무너집니다.",
    probe: "열린 질문 하나를 던지고, 다시 유도하지 않았을 때 원래 질문으로 돌아오는지 기다려 봅니다.",
    seenIn: "조현병 스펙트럼, 조증, 섬망 및 인지장애.",
    source: "Sims 9장",
  },
  Circumstantial: {
    definition: "불필요한 세부와 곁가지를 길게 거치지만 목표를 놓치지는 않아, 결국 질문에 답합니다. 감정 때문이 아니라 중요한 것과 덜 중요한 것을 가려내는 능력이 부족해 생기는 경우가 많습니다.",
    distinguish: "접선적 사고와 달리 답에 도달합니다. 사고 비약처럼 빠르지 않으며 오히려 느리고 꼼꼼합니다.",
    probe: "끼어들지 않고 기다려 결국 답이 나오는지 확인합니다. 시간이 부족하면 “핵심만 말씀해 주시겠어요?”로 재지시가 되는지도 봅니다.",
    seenIn: "강박적 성격, 지적장애, 뇌전증 및 기질적 뇌질환. 정상인에서도 일부 볼 수 있습니다.",
    source: "Sims 9장",
  },
  "Thought blocking": {
    definition: "말하던 생각의 흐름이 의식이 명료한 상태에서 갑자기 완전히 멈추고, 잠시 뒤 다른 주제로 시작하는 경우가 많습니다. 환자는 생각이 사라졌다고 하거나, 누군가 빼앗아 갔다고 해석하기도 합니다.",
    distinguish: "주의산만이나 불안으로 말을 잃는 것과 달리 갑작스럽고 이유가 없습니다. 환자가 외부 힘이 생각을 가져갔다고 믿으면 사고 탈취(사고 내용의 수동 경험)로 함께 기록합니다.",
    probe: "멈춘 직후 “방금 무슨 일이 있었나요? 생각이 어떻게 되었나요?”라고 물어 환자의 경험을 확인합니다.",
    seenIn: "조현병에서 특징적입니다. 심한 불안이나 피로에서 보이는 일시적 멈춤과는 구별합니다.",
    source: "Sims 9장",
  },
  Perseveration: {
    definition: "앞에서 한 대답이나 행동이, 질문이나 과제가 바뀐 뒤에도 그대로 반복됩니다. 새 과제로 전환하지 못하는 것이 핵심입니다.",
    distinguish: "강박사고처럼 원치 않는 생각에 저항하는 것이 아니며, 상동증처럼 목적 없는 동작을 반복하는 것도 아닙니다. 같은 주제로 돌아오는 몰두는 내용의 문제이고, 보속은 전환의 문제입니다.",
    probe: "서로 다른 질문(이름 → 날짜 → 장소)을 연달아 던지거나 간단한 도형 따라 그리기를 시켜 이전 반응이 섞여 나오는지 봅니다.",
    seenIn: "치매, 전두엽 손상, 뇌졸중 등 기질적 뇌질환을 먼저 생각합니다.",
    source: "Sims 5·10장",
  },
  "Clang association": {
    definition: "단어가 뜻이 아니라 소리의 닮음(운율, 비슷한 발음)에 따라 이어집니다.",
    distinguish: "사고 비약의 한 형태로 자주 나타납니다. 말비빔은 소리의 규칙조차 보이지 않는다는 점에서 다릅니다.",
    probe: "환자의 말을 그대로 받아 적어 단어 사이에 소리의 반복이나 운율이 있는지 확인합니다.",
    seenIn: "조증에서 흔하고, 조현병에서도 보입니다.",
    source: "Sims 9·10장",
  },
  "Word salad / Incoherence": {
    definition: "단어나 구절이 문법과 의미의 연결 없이 나열되어 듣는 사람이 내용을 전혀 이해할 수 없습니다. 연상 이완이 문장 안까지 진행된 가장 심한 형태입니다.",
    distinguish: "실어증은 기질적 언어 장애로 이해력·이름대기·따라 말하기 검사에서 결손이 드러납니다. 말비빔은 정신병적 사고 장애이며 신경학적 국소 징후가 없는 경우가 많습니다.",
    probe: "간단한 명령 따르기, 물건 이름 대기, 따라 말하기를 시켜 실어증과 구별합니다.",
    seenIn: "만성·중증 조현병, 심한 섬망. 갑자기 나타났다면 뇌졸중 등 기질적 원인을 우선 배제합니다.",
    source: "Sims 10장",
  },
  "Poverty of thought content": {
    definition: "말의 양은 충분하지만 모호하고 반복적이며 지나치게 추상적이거나 구체적이어서, 다 듣고 나도 전달된 정보가 거의 없습니다.",
    distinguish: "말수가 적은 언어 빈곤(alogia)과 달리 말은 많습니다. 우원 사고는 정보가 넘치지만, 내용 빈곤은 정보가 비어 있습니다.",
    probe: "환자의 대답을 한 문장으로 요약해 보려 할 때 요약할 내용이 없는지 확인합니다.",
    seenIn: "조현병의 음성 증상과 사고 장애.",
    source: "Sims 9장",
  },

  // 사고 내용 (Sims 8·9·17장)
  Delusion: {
    definition: "사실이 아니면서 반대 증거에도 흔들리지 않는 믿음으로, 환자의 교육·문화·사회적 배경으로 설명되지 않습니다. 환자에게는 정상적인 믿음과 똑같이 확실하게 느껴집니다. 이해할 수 있는 경로 없이 갑자기 떠오르면 일차 망상, 기분·환각 등 다른 경험에서 비롯되면 이차 망상으로 나눕니다.",
    distinguish: "지배관념은 내용이 이해 가능하고 문화적으로 받아들일 수 있으나 지나치게 집착하는 것입니다. 강박사고는 본인이 불합리하다고 알고 저항합니다. 문화·종교 공동체가 공유하는 믿음은 망상으로 보지 않습니다.",
    probe: "“그렇게 확신하게 된 근거가 무엇인가요?”, “혹시 그게 사실이 아닐 가능성도 있을까요?” 확신의 정도, 몰두, 행동에 미친 영향까지 함께 확인합니다.",
    seenIn: "조현병 스펙트럼, 망상장애, 정신병적 양상을 동반한 기분장애, 섬망·치매·물질 유발 정신병.",
    source: "Sims 8장",
  },
  "Persecutory delusion": {
    definition: "자신이나 가까운 사람이 감시·미행·음모·독살 등으로 해를 입고 있다는 망상으로, 가장 흔한 망상 내용입니다.",
    distinguish: "실제로 위협받는 상황이나 문화적 맥락의 불신과 구별해야 하며, 가능하면 보호자 정보로 사실 여부를 확인합니다. 관계사고만 있고 확신이 흔들리면 망상으로 단정하지 않습니다.",
    probe: "“누가, 왜, 어떤 방법으로 그렇게 한다고 생각하세요?”, “그래서 어떻게 대처하고 계세요?” 보복·방어 행동 계획은 위험도 평가로 이어집니다.",
    seenIn: "조현병, 망상장애, 정신병적 우울·조증, 섬망, 물질 유발 정신병.",
    source: "Sims 8장",
  },
  "Thought broadcasting / insertion / withdrawal": {
    definition: "자기 생각이 자신의 것이라는 느낌(사고의 소유감)이 무너진 경험입니다. 남의 생각이 머릿속에 들어온다(주입), 생각을 빼앗긴다(탈취), 생각이 밖으로 퍼져 남들이 안다(전파)고 경험하며, Schneider 1급 증상에 속합니다.",
    distinguish: "강박사고는 원치 않는 생각이라도 ‘내 생각’임을 압니다. 관계사고(남들이 나를 알아챈다는 느낌)나 독심술에 대한 막연한 믿음과도 구별해, 생각 자체가 외부로 나가거나 들어온다고 경험하는지 확인합니다.",
    probe: "“누군가 생각을 머릿속에 넣는 것 같은 느낌이 드세요?”, “생각이 빠져나가거나 다른 사람이 내 생각을 그대로 알아요?” 예를 들어 달라고 해서 경험의 질을 확인합니다.",
    seenIn: "조현병에서 특징적이지만 진단적이지는 않으며, 기분장애·기질성 정신병에서도 보일 수 있습니다.",
    source: "Sims 9장",
  },
  "Idea of reference": {
    definition: "다른 사람의 말이나 행동, 방송 같은 무관한 사건이 자신을 겨냥하거나 자신과 관련 있다고 느끼는 것입니다. 자의식이 강해진 상태에서 생기며, 환자가 그 느낌이 지나치다는 것을 어느 정도 압니다.",
    distinguish: "관계망상은 같은 내용을 흔들림 없이 확신하는 경우입니다. 관계사고는 “그런 느낌이 드는데 아닐 수도 있다”는 여지가 남아 있습니다.",
    probe: "“TV나 주변 사람들이 나에 대해 말하는 것 같은 느낌이 있나요?”에 이어 “얼마나 확신하세요? 아닐 수도 있을까요?”라고 확신의 정도를 묻습니다.",
    seenIn: "사회불안, 우울, 조현형·편집성 성격, 정신병의 전구기.",
    source: "Sims 8장",
  },
  "Ideas of influence": {
    definition: "자신의 생각·감정·충동·행동이 외부의 힘에 의해 만들어지거나 조종된다고 경험하는 것(수동 경험, 작위 체험)입니다. ‘내가 한다’는 주체감이 무너진 상태입니다.",
    distinguish: "강박행동은 내가 하기 싫어도 내가 하는 것임을 압니다. 은유적 표현(“뭔가에 홀린 듯이”)과 구별하려면 실제로 외부 힘이 작용한다고 믿는지 확인합니다.",
    probe: "“내 의지와 상관없이 누군가 몸이나 생각을 움직이게 하는 느낌이 있나요?” 구체적인 예와 그 힘의 정체를 묻습니다.",
    seenIn: "조현병(Schneider 1급 증상), 해리 상태와의 감별이 필요합니다.",
    source: "Sims 8·9장",
  },
  Obsession: {
    definition: "원치 않는 생각·심상·충동이 반복해서 떠오르며, 환자는 그것이 불합리하고 자기 마음에서 나온 것임을 알면서도 저항합니다. 저항할수록 불안이 커지고, 이를 줄이려는 강박행동이 뒤따르는 경우가 많습니다.",
    distinguish: "사고 주입과 달리 ‘내 생각’임을 압니다. 망상과 달리 불합리함을 압니다(병식이 떨어진 경우도 있음). 우울의 반추는 저항 없이 과거와 실패를 곱씹는 것이고, 걱정은 현실적인 주제에 대한 것입니다.",
    probe: "“원하지 않는데 자꾸 떠오르는 생각이 있나요? 그 생각이 말이 안 된다고 느끼시나요? 떨쳐내려고 하나요?”",
    seenIn: "강박장애, 우울장애, 신체이형장애. 일부 조현병에서도 동반됩니다.",
    source: "Sims 17장",
  },
  "Overvalued idea": {
    definition: "내용 자체는 다른 사람도 이해하고 받아들일 수 있지만, 강한 감정이 실려 삶을 지배할 만큼 지나치게 집착하는 믿음입니다(번역서 용어: 지배관념). 환자는 이를 자기 가치와 일치하는 것으로 여겨 저항하지 않습니다.",
    distinguish: "망상과 달리 내용이 문화적으로 이해 가능하고 확신의 근거가 현실과 이어져 있습니다. 강박사고와 달리 환자가 불합리하다고 느끼거나 저항하지 않습니다.",
    probe: "“그 생각이 하루 중 얼마나 차지하나요? 그 때문에 포기하거나 바꾼 것이 있나요?” 삶을 얼마나 지배하는지 확인합니다.",
    seenIn: "신경성 식욕부진증(체형·체중), 신체이형장애, 건강염려, 병적 질투, 편집성 성격.",
    source: "Sims 8장",
  },

  // 지각 (Sims 7·13장)
  "Auditory hallucination": {
    definition: "외부 자극이 없는데 소리나 목소리를 실제 지각처럼 바깥 공간에서 듣는 경험입니다. 내용, 인칭(나에게 말함/나를 3인칭으로 이야기함), 목소리 수, 시점을 함께 기록합니다. 내 행동을 실시간으로 해설하는 목소리, 서로 대화하는 목소리, 내 생각이 소리로 들리는 경험은 Schneider 1급 증상입니다.",
    distinguish: "가성환각은 ‘머릿속’에서 들리고 실제 지각만큼 생생하지 않습니다. 잠들 때·깰 때의 입면·출면 환각은 정상인에서도 흔합니다. 이름을 부르는 소리를 한두 번 들은 것은 의미가 작습니다.",
    probe: "“다른 사람은 못 듣는데 소리나 목소리가 들린 적 있나요? 귀로 들리나요, 머릿속에서 들리나요? 무슨 말을 하나요? 몇 명인가요?”",
    seenIn: "조현병 스펙트럼, 정신병적 기분장애(기분과 일치하는 내용), 알코올 환각증, 물질 유발 정신병.",
    source: "Sims 7장",
  },
  "Visual hallucination": {
    definition: "실제 자극 없이 사람, 동물, 형상, 빛 등을 보는 경험입니다. 형태가 없는 섬광부터 완전한 장면까지 다양합니다.",
    distinguish: "착각은 실제 대상을 잘못 보는 것입니다. 환시가 두드러지면 일차성 정신병보다 섬망, 물질 중독·금단, 루이체 치매, 파킨슨병, 시력 저하(Charles Bonnet 증후군), 뇌전증 같은 기질적 원인을 먼저 생각합니다.",
    probe: "“다른 사람은 못 보는 것이 보인 적 있나요? 언제, 어디서, 어떤 모습인가요?” 의식 수준, 지남력, 하루 중 변동을 함께 확인합니다.",
    seenIn: "섬망(특히 알코올 금단섬망의 작은 사람·동물 환시), 루이체 치매, 환각제·자극제.",
    source: "Sims 7장",
  },
  "Command hallucination": {
    definition: "특정 행동을 하라고 지시하는 환청입니다. 지시 내용과 환자가 그 명령에 따를지가 위험도 평가의 핵심입니다.",
    distinguish: "자기 생각 속의 충동이나 강박적 충동과 구별해, 외부 목소리로 경험되는지 확인합니다.",
    probe: "“목소리가 무언가를 하라고 시키나요? 무엇을 시키나요? 따른 적이 있나요? 따르지 않으면 어떻게 되나요?”",
    seenIn: "조현병, 정신병적 우울. 자해·타해 지시는 즉시 안전 평가와 연결합니다.",
    source: "Sims 7장",
  },
  "Tactile hallucination": {
    definition: "실제 자극 없이 피부 위나 아래에서 무언가 닿거나 기어다니거나 찌르는 느낌을 경험하는 것입니다. 벌레가 기어다니는 느낌(개미주행감)이 대표적입니다.",
    distinguish: "말초신경병증의 이상감각은 신경 분포를 따르고 ‘무언가가 있다’는 해석이 없습니다. 기생충 감염 망상(피부기생충망상)에서는 감각과 함께 확고한 믿음이 동반됩니다.",
    probe: "“피부에 무언가 기어다니거나 닿는 느낌이 있나요? 그게 무엇이라고 생각하세요?”",
    seenIn: "알코올·진정제 금단, 코카인·암페타민 사용, 섬망.",
    source: "Sims 7장",
  },
  "Olfactory / Gustatory hallucination": {
    definition: "실제로 없는 냄새나 맛을 느끼는 경험입니다. 대개 불쾌한 냄새(타는 냄새, 썩은 냄새)로 경험됩니다.",
    distinguish: "새로 생긴 후각·미각 환각은 측두엽 뇌전증, 뇌종양 같은 기질적 원인을 먼저 배제합니다. 몸에서 냄새가 난다는 믿음(후각관계증후군)은 환각보다 지배관념·망상에 가까울 수 있습니다.",
    probe: "“다른 사람은 못 맡는 냄새나 이상한 맛을 느낀 적 있나요? 그때 정신이 아득해지거나 기억이 끊긴 적은요?”",
    seenIn: "측두엽 뇌전증의 전조, 정신병적 우울(썩는 냄새), 조현병.",
    source: "Sims 7장",
  },
  "Responding to internal stimuli": {
    definition: "환자가 환각을 부인하거나 보고하지 못해도, 허공을 응시하며 대답하듯 중얼거리거나 웃고, 들리지 않는 소리에 고개를 돌리는 등 내적 자극에 반응하는 행동이 관찰되는 것입니다.",
    distinguish: "관찰 소견이므로 환자 보고와 구별해 기록합니다. 해리, 경련 후 상태, 지적장애의 혼잣말과도 구별합니다.",
    probe: "관찰한 행동을 구체적으로 적고 “방금 누구와 이야기하셨어요? 무엇을 들으셨나요?”라고 바로 물어 봅니다.",
    seenIn: "급성 정신병, 섬망.",
    source: "Sims 7장",
  },
  Illusion: {
    definition: "실제로 존재하는 대상이 다른 것으로 지각되는 것입니다. 피로·불안·기대가 클 때(예: 어두운 길에서 나무를 사람으로 봄), 의식이 흐릴 때 잘 생기며, 구름이나 얼룩에서 얼굴을 보는 파레이돌리아는 정상 경험입니다.",
    distinguish: "환각은 대상 없이 생기는 지각입니다. 착각은 대상이 있고, 주의를 기울이거나 조명이 바뀌면 교정되는 경우가 많습니다.",
    probe: "“무언가를 잘못 본 적이 있나요? 다시 보니 어땠나요?” 교정되는지 확인합니다.",
    seenIn: "섬망, 불안, 피로. 단독으로는 병적 의미가 작을 수 있습니다.",
    source: "Sims 7장",
  },
  Depersonalization: {
    definition: "자기 자신이 낯설고 비현실적으로 느껴지는 경험으로, 환자는 대개 “마치 ~인 것 같다”라고 표현합니다. 자신을 바깥에서 지켜보는 듯하거나, 감정이 사라져 기계처럼 움직이는 느낌이 들며 매우 불쾌하게 경험됩니다.",
    distinguish: "‘마치 그런 것 같다’는 느낌일 뿐 현실 검증은 유지됩니다. 실제로 몸이 바뀌었거나 죽었다고 믿는다면 신체·허무 망상입니다.",
    probe: "“내가 나 같지 않거나, 나를 밖에서 보는 느낌이 드나요? 그게 실제로 그렇다고 생각하세요, 아니면 그런 느낌이 드는 건가요?”",
    seenIn: "불안·공황, 우울, 외상 관련 장애, 이인증/비현실감 장애, 수면 부족, 대마 등 물질 사용.",
    source: "Sims 13장",
  },
  Derealization: {
    definition: "주변 세계가 낯설고 비현실적으로, 꿈속이나 유리막 너머처럼 느껴지는 경험입니다. 이인증과 함께 나타나는 경우가 많습니다.",
    distinguish: "세상이 실제로 가짜이거나 바꿔치기되었다고 믿으면 망상입니다(예: 망상 분위기, Capgras). 비현실감은 ‘그렇게 느껴질 뿐’임을 압니다.",
    probe: "“주변이 꿈속 같거나, 사물이 가짜처럼 느껴진 적이 있나요? 실제로 바뀌었다고 생각하세요?”",
    seenIn: "공황발작, 급성 스트레스, 해리 상태, 측두엽 뇌전증, 물질 사용.",
    source: "Sims 13장",
  },

  // 정동 (Sims 16장)
  "Restricted affect": {
    definition: "정서 표현은 있지만 그 범위와 강도가 평소 기대보다 좁은 상태입니다. 몇 가지 감정은 표현되지만 다양한 감정이 드러나지 않습니다.",
    distinguish: "둔마는 강도가 현저히 줄어든 것, 무감동(flat)은 거의 표현이 없는 것입니다. 문화적 표현 방식, 낯선 상황의 긴장, 항정신병약물로 인한 파킨슨증을 함께 고려합니다.",
    probe: "슬픈 이야기와 즐거운 이야기를 할 때 표정·목소리·몸짓의 변화를 비교합니다.",
    seenIn: "우울, 불안, 조현병 초기, 약물 부작용.",
    source: "Sims 16장",
  },
  "Blunted affect": {
    definition: "정서 표현의 강도가 현저히 줄고 감정 반응이 둔해진 상태입니다. 면담자가 정서적 교류(라포)를 느끼기 어렵습니다.",
    distinguish: "우울의 정동은 슬픔 쪽으로 기울어 있지만, 둔마는 감정 자체가 약합니다. 정신운동 지체, 약물 유발 파킨슨증(가면 얼굴)과 구별해야 합니다.",
    probe: "환자가 중요한 사건(가족 사망, 입원 사유)을 이야기할 때 정서 반응이 동반되는지 관찰합니다.",
    seenIn: "조현병의 음성 증상, 전두엽 손상, 중증 우울.",
    source: "Sims 16장",
  },
  "Flat affect": {
    definition: "정서 표현이 거의 없어 표정이 고정되고 목소리가 단조로운 상태로, 둔마의 가장 심한 형태입니다.",
    distinguish: "파킨슨병·약물 유발 파킨슨증, 긴장증, 중증 우울의 지체에서도 표정이 굳을 수 있으므로 신경학적 소견을 함께 봅니다.",
    probe: "면담 내내 표정·억양·몸짓 변화가 있는지, 웃는 장면에서도 반응이 없는지 관찰합니다.",
    seenIn: "만성 조현병, 파킨슨증, 긴장증, 중증 우울.",
    source: "Sims 16장",
  },
  Labile: {
    definition: "정서가 짧은 시간 안에 크게, 예측하기 어렵게 바뀌는 상태입니다. 작은 자극에도 울음·웃음이 쉽게 터지고 조절이 어렵습니다.",
    distinguish: "자극과 무관하게 웃음·울음이 터지고 내적 감정과도 일치하지 않으면 병적 웃음·울음(가성연수 정동)으로, 뇌졸중·다발성경화증 등 기질적 원인을 생각합니다.",
    probe: "정서 변화가 무엇에 의해 촉발되는지, 환자가 느끼는 감정과 표현이 일치하는지 묻습니다. “울 때 실제로 슬프세요?”",
    seenIn: "조증·혼재성 삽화, 섬망, 치매, 뇌손상, 경계성 성격.",
    source: "Sims 16장",
  },
  "Inappropriate / Incongruent": {
    definition: "드러나는 정서가 말하는 내용이나 상황과 맞지 않는 상태입니다. 슬픈 소식에 웃거나 즐거운 일에 화를 냅니다.",
    distinguish: "불안할 때의 긴장성 웃음이나 당혹감은 맥락으로 이해됩니다. 기분과 일치하지 않는 정동(mood-incongruent)과 상황에 부적절한 정동을 나눠 기록하면 좋습니다.",
    probe: "“지금 이 이야기를 하시면서 웃고 계신데, 어떤 기분이세요?”라고 물어 환자가 그 불일치를 어떻게 설명하는지 봅니다.",
    seenIn: "조현병, 전두엽 손상, 해리.",
    source: "Sims 16장",
  },
};

export type MseCompareRow = {
  /** MSE_SECTIONS option.label. 없으면 선택지에 없는 개념입니다. */
  label?: string;
  term: string;
  /** 영어 용어 */
  en: string;
  core: string;
  clue: string;
};

export type MseCompare = {
  key: string;
  /** MSE_SECTIONS section.key */
  section: string;
  title: string;
  titleEn: string;
  question: string;
  rows: MseCompareRow[];
  source: string;
};

export const MSE_COMPARES: MseCompare[] = [
  {
    key: "thoughtFormFlow",
    section: "thoughtForm",
    title: "말이 목표에서 벗어날 때",
    titleEn: "Loss of goal-directedness",
    question: "결국 답에 도달하는가, 연결 고리가 보이는가?",
    rows: [
      { label: "Circumstantial", term: "우원 사고", en: "Circumstantiality", core: "곁가지가 많지만 결국 답에 도달", clue: "느리고 꼼꼼함, 재지시에 반응" },
      { label: "Tangential", term: "접선적 사고", en: "Tangentiality", core: "비스듬히 벗어나 끝내 답하지 않음", clue: "문장 간 연결은 유지됨" },
      { label: "Flight of ideas / Rapid thinking", term: "사고 비약", en: "Flight of ideas", core: "빠른 속도, 우연한 연상으로 주제 전환", clue: "연결 고리는 보임, 압출 언어 동반" },
      { label: "Loose association", term: "연상 이완·탈선", en: "Loosening of association · Derailment", core: "생각 사이 연결 자체가 보이지 않음", clue: "환자도 연결을 설명하지 못함" },
      { label: "Word salad / Incoherence", term: "말비빔", en: "Word salad", core: "문장 안에서도 의미 연결이 무너짐", clue: "실어증 검사로 기질적 원인 감별" },
    ],
    source: "Sims 9·10장",
  },
  {
    key: "thoughtFormStop",
    section: "thoughtForm",
    title: "말이 느려지거나 멈출 때",
    titleEn: "Slowing and interruption of thought",
    question: "전체가 느린가, 갑자기 끊기는가, 전환이 안 되는가?",
    rows: [
      { label: "Slow / Hesitant thinking", term: "사고 지체", en: "Retardation of thought", core: "전체적으로 고르게 느리고 양이 적음", clue: "우울, 긴장증, 기질적 원인" },
      { label: "Thought blocking", term: "사고 차단", en: "Thought blocking", core: "명료한 의식에서 흐름이 갑자기 멈춤", clue: "“생각이 사라졌다/빼앗겼다”" },
      { label: "Perseveration", term: "보속", en: "Perseveration", core: "질문이 바뀌어도 이전 반응 반복", clue: "기질적 뇌질환을 먼저 고려" },
      { label: "Poverty of thought content", term: "사고 내용 빈곤", en: "Poverty of content", core: "말은 많지만 정보가 비어 있음", clue: "요약할 내용이 없음" },
    ],
    source: "Sims 5·9장",
  },
  {
    key: "beliefs",
    section: "thoughtContent",
    title: "망상 · 지배관념 · 강박사고 · 관계사고",
    titleEn: "Delusion · Overvalued idea · Obsession · Idea of reference",
    question: "확신이 흔들리는가, 내용이 이해 가능한가, 본인이 저항하는가?",
    rows: [
      { label: "Delusion", term: "망상", en: "Delusion", core: "사실이 아니고 반증에도 흔들리지 않음", clue: "문화로 설명되지 않음, 본인은 사실로 경험" },
      { label: "Overvalued idea", term: "지배관념", en: "Overvalued idea", core: "이해 가능한 내용에 지나치게 집착", clue: "감정이 실림, 저항하지 않음" },
      { label: "Obsession", term: "강박사고", en: "Obsession", core: "원치 않는 생각이 반복, 불합리함을 앎", clue: "‘내 생각’임을 알고 저항함" },
      { label: "Idea of reference", term: "관계사고", en: "Idea of reference", core: "무관한 일이 나와 관련된 것 같은 느낌", clue: "“아닐 수도 있다”는 여지가 남음" },
      { label: "Thought broadcasting / insertion / withdrawal", term: "사고의 수동 경험", en: "Thought insertion · withdrawal · broadcasting", core: "생각이 외부로 나가거나 들어옴", clue: "‘내 생각’이라는 소유감이 무너짐" },
    ],
    source: "Sims 8·9·17장",
  },
  {
    key: "falsePerception",
    section: "perception",
    title: "환각 · 가성환각 · 착각 · 이인증",
    titleEn: "Hallucination · Pseudohallucination · Illusion · Depersonalization",
    question: "대상이 있는가, 바깥 공간에서 실제처럼 경험되는가, ‘마치 ~같은’ 느낌인가?",
    rows: [
      { label: "Auditory hallucination", term: "환각", en: "Hallucination", core: "대상 없이, 바깥 공간에서 실제 지각처럼", clue: "환자는 실제로 들린다고 확신" },
      { term: "가성환각", en: "Pseudohallucination", core: "대상 없이, 마음속 공간에서 생생하게", clue: "“머릿속에서 들려요”, 실제 지각과 구별됨" },
      { label: "Illusion", term: "착각", en: "Illusion", core: "실제 대상을 다른 것으로 지각", clue: "다시 보면 교정되는 경우가 많음" },
      { term: "입면·출면 환각", en: "Hypnagogic · hypnopompic hallucination", core: "잠들 때·깰 때의 짧은 지각 경험", clue: "정상인에서도 흔함" },
      { label: "Depersonalization", term: "이인증·비현실감", en: "Depersonalization · Derealization", core: "나 또는 세상이 낯설고 비현실적인 느낌", clue: "‘마치 ~같다’, 현실 검증 유지" },
    ],
    source: "Sims 7·13장",
  },
  {
    key: "affectRange",
    section: "affect",
    title: "정동 표현이 줄었을 때",
    titleEn: "Reduced affective expression",
    question: "범위가 좁은가, 강도가 약한가, 거의 없는가? 다른 원인은 없는가?",
    rows: [
      { label: "Restricted affect", term: "제한된 정동", en: "Restricted affect", core: "표현은 있으나 범위가 좁음", clue: "몇 가지 감정만 드러남" },
      { label: "Blunted affect", term: "둔마된 정동", en: "Blunted affect", core: "강도가 현저히 감소", clue: "정서적 교류가 어려움" },
      { label: "Flat affect", term: "무감동 정동", en: "Flat affect", core: "표현이 거의 없음", clue: "고정된 표정, 단조로운 목소리" },
      { term: "약물 유발 파킨슨증", en: "Drug-induced parkinsonism", core: "표정 근육의 운동 감소(가면 얼굴)", clue: "강직·떨림·서동 동반, 감정은 보고함" },
      { term: "기분과 정동", en: "Mood vs. Affect", core: "기분은 환자가 보고하는 지속적 감정, 정동은 관찰되는 표현", clue: "둘의 일치 여부를 함께 기록" },
    ],
    source: "Sims 16장",
  },
];
