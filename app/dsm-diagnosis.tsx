"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  DSM_CHAPTERS,
  DSM_DISORDERS,
  DSM_DURATIONS,
  DSM_FACTS,
  DSM_SYMPTOM_GROUPS,
  DSM_SYMPTOMS,
  type DsmChapter,
  type DsmSymptomKey,
} from "./dsm-data";
import {
  DSM_NOTE_KEY,
  DURATION_KEY,
  STATUS_LABEL,
  criterionKey,
  criterionName,
  factKey,
  itemKey,
  markKey,
  rankDisorders,
  symptomKey,
  type DsmCriterionResult,
  type DsmDisorderResult,
  type DsmSource,
  type DsmStatus,
} from "./dsm-engine";

type Form = Record<string, string>;
type MseFindings = Record<string, Record<string, "present" | "absent">>;

// MSE에서 '있음(+)'으로 체크한 소견을 주호소 증상으로 옮깁니다.
const MSE_TO_SYMPTOMS: Record<string, DsmSymptomKey[]> = {
  "Psychomotor agitation": ["psychomotorAgitation"],
  "Psychomotor retardation": ["psychomotorRetardation"],
  "Hyperactivity": ["increasedEnergy"],
  "Catatonic feature": ["disorganizedBehavior"],
  "Negativism": ["disorganizedBehavior"],
  "Waxy flexibility / Catalepsy": ["disorganizedBehavior"],
  "Echopraxia": ["disorganizedBehavior"],
  "Echolalia": ["disorganizedBehavior"],
  "Pressured speech": ["pressuredSpeech"],
  "Neologism": ["disorganizedSpeech"],
  "Depressed": ["depressedMood"],
  "Angry / Irritable": ["irritableMood"],
  "Irritable": ["irritableMood"],
  "Elated / Expansive / Euphoric": ["elevatedMood"],
  "Empty / Guilty": ["worthlessness"],
  "Hopeless / Futile": ["hopelessness"],
  "Anhedonic": ["anhedonia"],
  "Blunted affect": ["negativeSymptoms"],
  "Flat affect": ["negativeSymptoms"],
  "Flight of ideas / Rapid thinking": ["racingThoughts"],
  "Loose association": ["disorganizedSpeech"],
  "Tangential": ["disorganizedSpeech"],
  "Clang association": ["disorganizedSpeech"],
  "Word salad / Incoherence": ["disorganizedSpeech"],
  "Distractibility": ["distractibility"],
  "Hopelessness / Worthlessness": ["hopelessness", "worthlessness"],
  "Self-blame / Regret": ["worthlessness"],
  "Delusion": ["delusions"],
  "Persecutory delusion": ["delusions"],
  "Grandiose delusion": ["delusions", "grandiosity"],
  "Jealous delusion": ["delusions"],
  "Somatic / Nihilistic delusion": ["delusions"],
  "Erotomanic delusion": ["delusions"],
  "Thought broadcasting / insertion / withdrawal": ["delusions"],
  "Delusional perception": ["delusions"],
  "Obsession": ["obsessions"],
  "Suicidal ideation / plan": ["suicidalThoughts"],
  "Auditory hallucination": ["hallucinations"],
  "Visual hallucination": ["hallucinations"],
  "Command hallucination": ["hallucinations"],
  "Tactile hallucination": ["hallucinations"],
  "Olfactory / Gustatory hallucination": ["hallucinations"],
  "Responding to internal stimuli": ["hallucinations"],
  "Depersonalization": ["dissociation"],
  "Derealization": ["dissociation"],
  "Drowsy / Fluctuating": ["inattention", "fluctuation"],
  "Disoriented": ["disorientation"],
  "Impaired concentration": ["poorConcentration"],
  "Impaired memory": ["memoryImpairment"],
  "Confabulation": ["memoryImpairment"],
};

const SOURCE_LABEL: Record<DsmSource, string> = {
  manual: "직접 입력",
  symptom: "증상에서",
  fact: "공통 확인",
  duration: "지속 기간",
};

const STATUS_ICON: Record<DsmStatus, string> = { met: "✓", unknown: "?", notmet: "✕" };

// 휴대폰 폭에서는 증상 영역을 접어 둡니다. 서버 렌더링에서는 넓은 화면으로 봅니다.
const COMPACT_QUERY = "(max-width: 760px)";
const subscribeCompact = (onChange: () => void) => {
  const query = window.matchMedia(COMPACT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useCompact = () => useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT_QUERY).matches, () => false);

const JUST_MET_MS = 8000;

export function DsmDiagnosis({
  form,
  setField,
  toggleFormValue,
  mseSelections,
  organicAlerts,
  onJump,
}: {
  form: Form;
  setField: (key: string, value: string) => void;
  toggleFormValue: (key: string, value: string) => void;
  mseSelections: MseFindings;
  organicAlerts: number;
  onJump: (id: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const [showWeak, setShowWeak] = useState(false);
  const [chapter, setChapter] = useState<DsmChapter | "all">("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const compact = useCompact();

  const selectedSymptoms = DSM_SYMPTOMS.filter((symptom) => form[symptomKey(symptom.key)] === "present");
  const mseSuggested = [...new Set(Object.values(mseSelections).flatMap((findings) =>
    Object.entries(findings)
      .filter(([, finding]) => finding === "present")
      .flatMap(([label]) => MSE_TO_SYMPTOMS[label] ?? [])))]
    .filter((key) => form[symptomKey(key)] !== "present");

  const ranked = rankDisorders(form, showAll);
  const visible = showAll && chapter !== "all" ? ranked.filter((result) => result.disorder.chapter === chapter) : ranked;
  const metCount = ranked.filter((result) => result.status === "met").length;
  // 후보 보기에서는 일치 증상이 1개뿐인 약한 후보를 따로 접어 둡니다.
  // 펼쳐 둔 카드는 기준을 답하는 동안 순서가 바뀌어 사라지지 않도록 맨 앞에 고정합니다.
  const isExpanded = (result: DsmDisorderResult) => expanded[result.disorder.code] ?? false;
  const pinOpen = (list: DsmDisorderResult[]) => [...list.filter(isExpanded), ...list.filter((result) => !isExpanded(result))];
  const strong = pinOpen(showAll ? visible : visible.filter((result) => !result.weak));
  const weak = showAll ? [] : pinOpen(visible.filter((result) => result.weak));

  // 새로 기준을 충족한 진단을 알려 줍니다. 렌더링 중 이전 값과 비교하는 React 권장 방식입니다.
  const metNow = rankDisorders(form, true).filter((result) => result.status === "met").map((result) => result.disorder.code);
  const metKey = metNow.join(",");
  const hasInput = Object.keys(form).some((key) => key.startsWith("dsm") && Boolean(form[key]));
  const [prevMet, setPrevMet] = useState({ key: metKey, hadInput: hasInput });
  const [justMet, setJustMet] = useState<string[]>([]);
  if (prevMet.key !== metKey) {
    const before = new Set(prevMet.key.split(",").filter(Boolean));
    const added = metNow.filter((code) => !before.has(code));
    setPrevMet({ key: metKey, hadInput: hasInput });
    // 임시 저장 복원처럼 빈 상태에서 한꺼번에 채워진 경우는 알리지 않습니다.
    setJustMet(prevMet.hadInput ? added : []);
  } else if (prevMet.hadInput !== hasInput) {
    setPrevMet({ key: metKey, hadInput: hasInput });
  }
  useEffect(() => {
    if (!justMet.length) return;
    const timer = window.setTimeout(() => setJustMet([]), JUST_MET_MS);
    return () => window.clearTimeout(timer);
  }, [justMet]);
  const justMetDisorders = DSM_DISORDERS.filter((disorder) => justMet.includes(disorder.code));

  const importMse = () => mseSuggested.forEach((key) => setField(symptomKey(key), "present"));
  const clearSymptoms = () => selectedSymptoms.forEach((symptom) => setField(symptomKey(symptom.key), ""));
  const addToImpression = (result: DsmDisorderResult) => {
    const line = `${result.disorder.name} (${result.disorder.englishName}, ${result.disorder.icd})`;
    const current = form.impression?.trim() ?? "";
    if (current.includes(result.disorder.name)) return;
    setField("impression", current ? `${current}\n${line}` : line);
  };

  const renderCard = (result: DsmDisorderResult) => (
    <DisorderCard
      key={result.disorder.code}
      result={result}
      form={form}
      justMet={justMet.includes(result.disorder.code)}
      open={expanded[result.disorder.code] ?? false}
      onToggle={() => setExpanded((current) => ({ ...current, [result.disorder.code]: !(current[result.disorder.code] ?? false) }))}
      toggleFormValue={toggleFormValue}
      onAddImpression={() => addToImpression(result)}
      onJump={onJump}
    />
  );

  return (
    <>
      {organicAlerts > 0 && (
        <div className="scale-alert" role="status">
          <span aria-hidden="true">!</span>
          <p><b>감별진단에서 의학적 원인 시사 소견 {organicAlerts}개</b> 일차성 정신질환으로 진단하기 전에 원인을 먼저 확인하고, &lsquo;물질·약물·의학적 상태로 설명되지 않음&rsquo; 항목을 신중히 판단하세요.</p>
        </div>
      )}

      <div className="ddx-block">
        <div className="ddx-block-heading dsm-heading-row">
          <div>
            <h3>1. 주호소 증상</h3>
            <p>환자가 호소하거나 관찰된 증상을 고르세요. 선택한 증상은 관련된 모든 진단기준에 자동으로 반영됩니다.</p>
          </div>
          <div className="dsm-heading-actions">
            {mseSuggested.length > 0 && (
              <button type="button" onClick={importMse}>MSE 소견 {mseSuggested.length}개 가져오기</button>
            )}
            {selectedSymptoms.length > 0 && (
              <button type="button" className="quiet" onClick={clearSymptoms}>선택 해제</button>
            )}
          </div>
        </div>
        <div className="dsm-symptom-groups">
          {DSM_SYMPTOM_GROUPS.map((group, index) => {
            const picked = group.symptoms.filter((symptom) => form[symptomKey(symptom.key)] === "present");
            const count = picked.length;
            // 넓은 화면은 모두 펼치고, 휴대폰은 첫 영역과 고른 증상이 있는 영역만 펼칩니다.
            const open = !compact || (openGroups[group.key] ?? (count > 0 || index === 0));
            const chipsId = `dsm-group-${group.key}`;
            return (
              <fieldset className={`dsm-symptom-group ${open ? "" : "collapsed"}`} key={group.key}>
                <legend>
                  <button
                    type="button"
                    className="dsm-group-toggle"
                    aria-expanded={compact ? open : undefined}
                    aria-controls={compact ? chipsId : undefined}
                    tabIndex={compact ? undefined : -1}
                    onClick={() => compact && setOpenGroups((current) => ({ ...current, [group.key]: !open }))}
                  >
                    <b>{group.label}</b>
                    {count > 0 && <span className="dsm-group-count">{count}</span>}
                    {!open && count > 0 && <small>{picked.map((symptom) => symptom.label).join(", ")}</small>}
                    <i aria-hidden="true">{open ? "⌃" : "⌄"}</i>
                  </button>
                </legend>
                <div className="ddx-chips" id={chipsId} hidden={!open}>
                  {group.symptoms.map((symptom) => {
                    const selected = form[symptomKey(symptom.key)] === "present";
                    return (
                      <button
                        type="button"
                        key={symptom.key}
                        className={selected ? "selected" : ""}
                        aria-pressed={selected}
                        title={symptom.hint}
                        onClick={() => toggleFormValue(symptomKey(symptom.key), "present")}
                      >
                        {selected && <span aria-hidden="true">✓ </span>}{symptom.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>
        {selectedSymptoms.length > 0 && (
          <p className="dsm-selected">선택한 증상 {selectedSymptoms.length}개: {selectedSymptoms.map((symptom) => symptom.label).join(", ")}</p>
        )}
      </div>

      <div className="ddx-block">
        <div className="ddx-block-heading">
          <h3>2. 공통 확인 사항</h3>
          <p>여러 진단에 공통으로 쓰이는 기준입니다. 한 번 답하면 관련 진단에 모두 반영됩니다.</p>
        </div>
        <div className="dsm-duration">
          <b id="dsm-duration-label">주 증상 지속 기간</b>
          <div className="ddx-symptom-filter" role="group" aria-labelledby="dsm-duration-label">
            {DSM_DURATIONS.map((duration) => (
              <button
                type="button"
                key={duration.key}
                className={form[DURATION_KEY] === duration.key ? "selected" : ""}
                aria-pressed={form[DURATION_KEY] === duration.key}
                onClick={() => toggleFormValue(DURATION_KEY, duration.key)}
              >
                {duration.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mse-options ddx-flags">
          {DSM_FACTS.map((fact) => {
            const finding = form[factKey(fact.key)];
            return (
              <div className={`mse-option ${finding ?? ""}`} key={fact.key}>
                <div className="mse-option-text">
                  <b>{fact.label}</b>
                  <small>{fact.detail}</small>
                </div>
                <div className="mse-finding" role="group" aria-label={fact.label}>
                  {(["present", "absent"] as const).map((option) => (
                    <button
                      type="button"
                      key={option}
                      className={option}
                      aria-pressed={finding === option}
                      onClick={() => toggleFormValue(factKey(fact.key), option)}
                    >
                      {option === "present" ? "+ 예" : "− 아니오"}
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
          <h3>3. 후보 진단과 기준 점검</h3>
          <p>선택한 증상과 관련된 진단을 기준 충족 → 확인 필요 → 미충족 순으로 보여 줍니다. 진단을 펼쳐 남은 기준을 확인하세요.</p>
        </div>
        {justMetDisorders.length > 0 && (
          <div className="dsm-just-met" role="status">
            <span aria-hidden="true">✓</span>
            <p><b>{justMetDisorders.map((disorder) => disorder.name).join(", ")}</b> 진단기준을 모두 충족했습니다. 임상 판단으로 확인한 뒤 진단 또는 R/O로 표시하세요.</p>
            <button type="button" onClick={() => setJustMet([])} aria-label="알림 닫기">×</button>
          </div>
        )}
        <div className="ddx-count">
          <p>
            {showAll ? `전체 ${ranked.length}개 진단` : `후보 ${strong.length}개`}
            {metCount > 0 && <> · <b className="dsm-met-count">기준 충족 {metCount}개</b></>}
          </p>
          <button type="button" onClick={() => setShowAll((current) => !current)}>
            {showAll ? "후보만 보기" : "전체 진단 보기"}
          </button>
        </div>
        {showAll && (
          <div className="ddx-tabs" role="tablist" aria-label="진단 분류">
            {([{ key: "all", title: "전체" }, ...DSM_CHAPTERS] as Array<{ key: DsmChapter | "all"; title: string }>).map((item) => (
              <button
                type="button"
                role="tab"
                key={item.key}
                className={chapter === item.key ? "active" : ""}
                aria-selected={chapter === item.key}
                onClick={() => setChapter(item.key)}
              >
                {item.title}
              </button>
            ))}
          </div>
        )}
        {visible.length === 0 ? (
          <p className="dsm-empty">위에서 주호소 증상을 선택하면 관련된 진단이 여기에 나타납니다. 증상과 관계없이 살펴보려면 &lsquo;전체 진단 보기&rsquo;를 누르세요.</p>
        ) : (
          <>
            {strong.length > 0 ? (
              <div className="dsm-list">{strong.map(renderCard)}</div>
            ) : (
              <p className="dsm-empty">증상이 2개 이상 겹치는 후보가 아직 없습니다. 증상을 더 선택하거나 아래의 관련성 낮은 후보를 확인하세요.</p>
            )}
            {weak.length > 0 && (
              <div className="dsm-weak">
                <button type="button" className="dsm-weak-toggle" aria-expanded={showWeak} onClick={() => setShowWeak((current) => !current)}>
                  <span>관련성 낮은 후보 {weak.length}개</span>
                  <small>{weak.map((result) => result.disorder.name).join(", ")}</small>
                  <span aria-hidden="true">{showWeak ? "⌃" : "⌄"}</span>
                </button>
                {showWeak && <div className="dsm-list">{weak.map(renderCard)}</div>}
              </div>
            )}
          </>
        )}
      </div>

      <label className="field">
        <span>진단 메모</span>
        <textarea
          rows={3}
          value={form[DSM_NOTE_KEY] || ""}
          onChange={(event) => setField(DSM_NOTE_KEY, event.target.value)}
          placeholder="추가로 확인할 병력, 보호자 정보, 감별이 남은 진단"
        />
      </label>
      <p className="scale-note">
        기준 문구는 DSM-5-TR 진단기준을 점검용으로 요약한 것으로 원문이 아닙니다. 이 도구는 기준 충족 가능성을 정리해 줄 뿐 진단을 내리지 않으며, 최종 진단은 원문 기준과 면담·병력·검사를 종합한 임상 판단으로 결정합니다.
      </p>
    </>
  );
}

function DisorderCard({
  result,
  form,
  justMet,
  open,
  onToggle,
  toggleFormValue,
  onAddImpression,
  onJump,
}: {
  result: DsmDisorderResult;
  form: Form;
  justMet: boolean;
  open: boolean;
  onToggle: () => void;
  toggleFormValue: (key: string, value: string) => void;
  onAddImpression: () => void;
  onJump: (id: string) => void;
}) {
  const { disorder } = result;
  const mark = form[markKey(disorder.code)];
  const pending = result.criteria.filter((criterion) => criterion.status === "unknown");
  const failed = result.criteria.filter((criterion) => criterion.status === "notmet");
  const { core, shared } = result;
  const chapterTitle = DSM_CHAPTERS.find((item) => item.key === disorder.chapter)?.title;
  const detailId = `dsm-detail-${disorder.code}`;

  return (
    <article className={`dsm-card ${result.status} ${open ? "open" : ""} ${justMet ? "just-met" : ""}`}>
      <header>
        <div>
          <em>{chapterTitle}</em>
          <h4>{disorder.name}</h4>
          <span>{disorder.englishName} · {disorder.icd}</span>
        </div>
        <strong className={`dsm-status ${result.status}`}>{STATUS_ICON[result.status]} {STATUS_LABEL[result.status]}</strong>
      </header>

      <div className="dsm-progress" aria-label={`핵심 기준 ${core.total}개 중 충족 ${core.met}, 확인 필요 ${core.unknown}, 미충족 ${core.notMet}`}>
        <span className="met" style={{ flexGrow: core.met }} />
        <span className="unknown" style={{ flexGrow: core.unknown }} />
        <span className="notmet" style={{ flexGrow: core.notMet }} />
      </div>
      <p className="dsm-progress-text">
        핵심 기준 {core.met}/{core.total} 충족
        {core.unknown > 0 && <> · 확인 필요 {core.unknown}</>}
        {core.notMet > 0 && <> · 미충족 {core.notMet}</>}
        {shared.total > 0 && <> · 공통 {shared.met}/{shared.total}</>}
        {result.matchedSymptoms.length > 0 && <> · 일치 증상 {result.matchedSymptoms.length}</>}
      </p>
      {!open && (pending.length > 0 || failed.length > 0) && (
        <p className="dsm-missing">
          {failed.length > 0 && <span className="notmet"><b>미충족</b> {failed.map((criterion) => criterionName(criterion.criterion)).join(", ")}</span>}
          {pending.length > 0 && <span><b>확인 필요</b> {pending.map((criterion) => criterionName(criterion.criterion)).join(", ")}</span>}
        </p>
      )}

      <div className="dsm-card-actions">
        <div className="mse-finding" role="group" aria-label={`${disorder.name} 임상 판단`}>
          <button type="button" className="present" aria-pressed={mark === "dx"} onClick={() => toggleFormValue(markKey(disorder.code), "dx")}>진단</button>
          <button type="button" className="absent" aria-pressed={mark === "ro"} onClick={() => toggleFormValue(markKey(disorder.code), "ro")}>R/O</button>
        </div>
        <button type="button" className={`ddx-more ${open ? "expanded" : ""}`} aria-expanded={open} aria-controls={detailId} onClick={onToggle}>
          <span>{open ? "기준 접기" : "기준 점검"}</span>
          <span aria-hidden="true">⌄</span>
        </button>
      </div>

      {open && (
        <div className="dsm-detail" id={detailId}>
          <ol className="dsm-criteria">
            {result.criteria.map((criterion) => (
              <CriterionRow
                key={criterion.criterion.id}
                code={disorder.code}
                result={criterion}
                form={form}
                toggleFormValue={toggleFormValue}
              />
            ))}
          </ol>
          {disorder.note && <p className="dsm-note"><b>참고</b>{disorder.note}</p>}
          <div className="dsm-links">
            <button type="button" onClick={onAddImpression}>진단적 인상에 추가</button>
            {disorder.scales?.map((scale) => (
              <button type="button" key={scale.id} className="quiet" onClick={() => onJump(scale.id)}>{scale.label}로 이동</button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function CriterionRow({
  code,
  result,
  form,
  toggleFormValue,
}: {
  code: string;
  result: DsmCriterionResult;
  form: Form;
  toggleFormValue: (key: string, value: string) => void;
}) {
  const { criterion } = result;
  const key = criterionKey(code, criterion.id);
  const manual = form[key];

  return (
    <li className={`dsm-criterion ${result.status}`}>
      <div className="dsm-criterion-head">
        <span className="dsm-criterion-id">{criterion.id}</span>
        <div className="dsm-criterion-text">
          <p>{criterion.label}</p>
          <small>
            <span className={`dsm-pill ${result.status}`}>{STATUS_ICON[result.status]} {STATUS_LABEL[result.status]}</span>
            {criterion.kind === "count" && (
              <span className="dsm-count">{result.metCount}개 있음 · {result.min}개 이상 필요{result.minReason ? ` (${result.minReason})` : ""}</span>
            )}
            {result.source && result.source !== "manual" && <span className="dsm-source">{SOURCE_LABEL[result.source]}</span>}
          </small>
        </div>
        {criterion.kind !== "count" && (
          <AnswerButtons
            label={`${criterion.id} 기준`}
            value={manual}
            autoStatus={result.source && result.source !== "manual" ? result.status : undefined}
            onSelect={(value) => toggleFormValue(key, value)}
          />
        )}
      </div>
      {criterion.kind === "count" && result.items && (
        <ul className="dsm-items">
          {result.items.map((item) => {
            const itemFormKey = itemKey(code, criterion.id, item.item.id);
            return (
              <li key={item.item.id} className={item.status}>
                <span className="dsm-item-mark" aria-hidden="true">{item.status === "met" ? "●" : item.status === "notmet" ? "○" : "·"}</span>
                <span className="dsm-item-text">
                  {item.item.label}
                  {item.source && item.source !== "manual" && <small className="dsm-source">{SOURCE_LABEL[item.source]}</small>}
                </span>
                <AnswerButtons
                  label={item.item.label}
                  value={form[itemFormKey]}
                  autoStatus={item.source && item.source !== "manual" ? item.status : undefined}
                  onSelect={(value) => toggleFormValue(itemFormKey, value)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function AnswerButtons({
  label,
  value,
  autoStatus,
  onSelect,
}: {
  label: string;
  value?: string;
  autoStatus?: DsmStatus;
  onSelect: (value: "met" | "notmet") => void;
}) {
  return (
    <div className="mse-finding dsm-answer" role="group" aria-label={label}>
      <button type="button" className={`present ${!value && autoStatus === "met" ? "auto" : ""}`} aria-pressed={value === "met"} onClick={() => onSelect("met")}>+</button>
      <button type="button" className={`absent ${!value && autoStatus === "notmet" ? "auto" : ""}`} aria-pressed={value === "notmet"} onClick={() => onSelect("notmet")}>−</button>
    </div>
  );
}
