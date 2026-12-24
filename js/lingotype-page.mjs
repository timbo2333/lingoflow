import {
  analyzeInput, applyFullWordHint, determineCurrentTarget, getCorrectionRange, getHint, normalizeSentence
} from "./lingotype-sentence-practice.mjs";
import { loadPracticeSentences, preparePracticeSource, selectPracticeRound } from "./lingotype-content.mjs?v=public-retry-v1";

import { learningQueries, listAttempts, recommendPractice, recordAttempt } from "./learning-memory.mjs?v=recommendations-v1";
import { loadPublicLearningContent, loadPublicReviewContent } from "./public-content-store.mjs?v=public-retry-v1";
import { buildReviewMaterials, REVIEW_LABELS, reviewLetterHint } from "./review-materials.mjs?v=word-target";

const reviewDescriptions = {
  word: "根据已有查询和收藏中的中文释义，回忆对应的英文单词。",
  phrase: "根据中文含义，回忆已收藏或精选文章中的英文短语。",
  cloze: "根据真实原文和中文提示，填入原文使用的词或短语。"
};
const reviewSources = { personal:"定制短文", query: "本机查词", favorite: "我的收藏", public: "精选阅读" };

export function createPracticePage(root, { speak, getAccount, readScope, getLearningData }) {
  const ui = Object.fromEntries(Array.from(root.querySelectorAll("[data-practice]"), node => [
    node.dataset.practice, node
  ]));
  const sections = [ui.setup, ui.study, ui.recall, ui.review, ui.summary];
  const browser = root.ownerDocument.defaultView;
  let lifecycle;
  let load;
  let stopSpeech;
  let account;
  let source;
  let answer = ui.answer;
  let round;
  let phase;
  let memory;
  let sourceOptions;
  let activity;
  let suggestions;
  let submitted, composing, hint, audioHintUsed, reported;

  function stopAudio() {
    stopSpeech?.();
    stopSpeech = undefined;
    ui.audioNotice.textContent = "";
  }

  function playAudio() {
    if (!round) return;
    stopAudio();
    stopSpeech = speak(round.sentences[round.index].english, () => {
      ui.audioNotice.textContent = "暂时无法播放，可以继续练习。";
    });
    if (stopSpeech && phase === ui.recall && !audioHintUsed) {
      round.hints++;
      audioHintUsed = true;
      if (memory) {
        memory.heardOriginal = true;
        saveMemory();
      }
    }
  }

  function show(section, focus = true) {
    phase = section;
    sections.forEach(other => { other.hidden = other !== section; });
    ui.end.hidden = ![ui.study, ui.recall, ui.review].includes(section);
    if (focus) section.querySelector("h3").focus();
  }

  function resetSentence() {
    ui.studyEnglish.textContent = "";
    ui.studyChinese.textContent = "";
    ui.studyChunks.replaceChildren();
    ui.prompt.textContent = "";
    ui.reviewEnglish.textContent = "";
    ui.reviewChinese.textContent = "";
    ui.reviewChunks.replaceChildren();
    ui.reviewKeywords.replaceChildren();
    ui.answer.value = ui.shortAnswer.value = "";
    ui.feedback.replaceChildren();
    ui.feedbackStatus.textContent = "";
    ui.hintReadout.textContent = "";
    for (const field of [ui.recallContext, ui.extraContext, ui.recallSource]) {
      field.textContent = "";
      field.hidden = true;
    }
    ui.contextHint.hidden = true;
    submitted = false;
    composing = false;
    hint = null;
    audioHintUsed = false;
    reported = new Set();
  }

  function showSetup(message = "") {
    load?.abort();
    load = undefined;
    suggestions?.abort();
    suggestions = undefined;
    stopAudio();
    round = undefined;
    memory = undefined;
    resetSentence();
    ui.progress.hidden = true;
    ui.progress.textContent = "";
    ui.roundMeter.hidden = true;
    ui.roundMeter.value = 0;
    for (const field of [ui.completedCount, ui.skippedCount, ui.remainingCount, ui.differenceCount, ui.hintCount]) {
      field.textContent = "";
    }
    ui.start.disabled = false;
    ui.notice.textContent = message;
    show(ui.setup, false);
  }

  function renderWords(list, words) {
    list.parentElement.hidden = !words.length;
    list.replaceChildren(...words.map(word => {
      const item = root.ownerDocument.createElement("li");
      item.textContent = word;
      return item;
    }));
  }

  function rememberFirstCheck(analysis) {
    if (!memory || memory.firstCheck || !answer.value.trim()) return;
    memory.firstCheck = analysis.complete ? "matched" : "different";
    memory.differences = analysis.errors.slice(0, 40).map(issue => ({
      type: issue.type,
      expected: analysis.targetTokens[issue.targetIndex]?.text.slice(0, 100) ?? "",
      entered: analysis.tokens[issue.inputIndex]?.text.slice(0, 100) ?? ""
    }));
  }

  function saveMemory(result = "in-progress") {
    if (!memory || getAccount() !== memory.owner) return;
    if (result === "interrupted" && !memory.answered && !memory.firstCheck &&
        !memory.hintCount && !memory.heardOriginal && !memory.usedContext) return;
    const session = lifecycle;
    const target = sourceOptions.target;
    void recordAttempt({ ...memory, result, at: new Date().toISOString() }).catch(() => {
      if (target) target.saveFailed = true;
      if (session && lifecycle === session && !root.hidden) ui.memoryStatus.textContent = "本次练习暂未能保存到本机。";
    });
  }

  async function chooseRecommendations(mode) {
    if (suggestions || load || phase !== ui.setup) return;
    const request = new AbortController();
    suggestions = request;
    const { signal } = request;
    const unchanged = () => !signal.aborted && getAccount() === account;
    ui.notice.textContent = "正在找可以练习的句子…";
    try {
      const scope = await readScope();
      if (!unchanged()) return;
      if (!scope) {
        ui.notice.textContent = "暂时无法确认学习档案归属。请稍后再试。";
        return;
      }
      const { queryEvents, baselines, project } = getLearningData(scope);
      const [catalog, attempts] = await Promise.all([
        loadPublicLearningContent({ signal }), mode === "retry" ? listAttempts(scope.owner) : []
      ]);
      const currentScope = await readScope();
      if (!unchanged() || scope.owner !== currentScope?.owner ||
          scope.includeWorkspace !== currentScope.includeWorkspace) return;
      const matches = recommendPractice(mode, catalog.sentences, {
        attempts, queries: learningQueries(queryEvents, baselines, scope, project)
      });
      if (!matches.length) {
        ui.notice.textContent = mode === "retry"
          ? "当前题库里没有可再次练习的困难句子（0 句）。"
          : "当前题库中没有与近期查词匹配的句子（0 句）。可以选择随心练习。";
        return;
      }
      selectSource({ kind: "sentences", sentences: matches.map(({ sentence }) => sentence) }, {
        memorySource: mode,
        articleTitles: new Map(catalog.articles.map(article => [article.id, article.titleZh])),
        reason: mode === "lookup" ? [...new Set(matches.map(item => item.reason))].slice(0, 3).join("；")
          : "来自用过提示、查看过原句或与原句有差异的练习。"
      });
    } catch {
      if (unchanged()) ui.notice.textContent = "暂时无法查找练习内容，请稍后再试。";
    } finally {
      if (suggestions === request) suggestions = undefined;
    }
  }

  function startSentence() {
    stopAudio();
    resetSentence();
    const item = round.sentences[round.index];
    const { id, english, chinese, chunks, contentVersion, articleId = null } = item;
    const singleWord = activity === "word" || (activity === "cloze" && !/\s/.test(english));
    answer = singleWord ? ui.shortAnswer : ui.answer;
    ui.shortAnswer.hidden = !singleWord;
    ui.answer.hidden = singleWord;
    ui.answer.rows = activity ? 2 : 3;
    ui.answer.maxLength = activity ? 96 : 480;
    ui.answer.placeholder = activity ? "Type the target expression" : "Type the sentence you just learned";
    ui.answer.classList.toggle("practiceAnswerCompact", Boolean(activity));
    ui.answerLabel.htmlFor = answer.id;
    memory = round.owner && globalThis.crypto?.randomUUID ? {
      owner: round.owner, id: crypto.randomUUID(), sentenceId: id, contentVersion, english,
      source: activity ? "sentences" : sourceOptions.memorySource || source.kind, articleId,
      articleTitle: (item.articleTitle || sourceOptions.articleTitles?.get(articleId) || sourceOptions.articleTitle || "").slice(0, 240) || null,
      ...(activity ? { activity, materialSource: item.source, usedContext: false } : {}),
      firstCheck: null, answered: false, hintCount: 0, heardOriginal: false, differences: []
    } : undefined;
    const unit = activity ? "题" : "句";
    ui.progress.textContent = `第 ${round.index + 1} ${unit} / 共 ${round.sentences.length} ${unit}`;
    ui.progress.hidden = false;
    ui.roundMeter.max = round.sentences.length;
    ui.roundMeter.value = round.completed + round.skipped + round.revealed;
    ui.roundMeter.hidden = false;
    if (activity) {
      ui.prompt.textContent = chinese;
      ui.recallContext.textContent = activity === "cloze" ? item.context : "";
      ui.recallContext.hidden = activity !== "cloze";
      ui.recallSource.textContent = [sourceOptions.onReturn && (activity === "cloze" ? "请回忆原文表达" : "请回忆目标表达"), reviewSources[item.source], item.promptSourceTitle].filter(Boolean).join(" · ");
      ui.recallSource.hidden = false;
      ui.contextHint.hidden = !contextHintText();
      ui.contextHint.textContent = activity === "cloze" ? "查看中文语境" : "查看原文语境";
      ui.hint.disabled = !english.split(/\s+/).some(word => word.length > 1);
      show(ui.recall);
      return;
    }
    ui.studyEnglish.textContent = english;
    ui.studyChinese.textContent = chinese;
    renderWords(ui.studyChunks, chunks);
    show(ui.study);
  }

  async function loadReview(signal) {
    const scope = await readScope();
    if (signal.aborted || !scope || scope.owner !== getAccount()) return { scope: null, sentences: [] };
    if (sourceOptions.personalOwner) {
      return { scope, sentences: scope.owner === sourceOptions.personalOwner ? sourceOptions.materials : [] };
    }
    const catalog = activity && activity !== "word" ? await loadPublicReviewContent({ signal }).catch(() => ({})) : {};
    const latest = await readScope();
    if (signal.aborted || scope.owner !== latest?.owner || scope.includeWorkspace !== latest.includeWorkspace || scope.owner !== getAccount()) {
      return { scope: null, sentences: [] };
    }
    return { scope, sentences: buildReviewMaterials(activity, getLearningData(scope), scope, catalog) };
  }

  function beginRound(sentences,scope) {
    round = {
      sentences,
      index: 0, completed: 0, skipped: 0, revealed: 0, differences: 0, hints: 0,
      owner: scope?.owner === getAccount() ? scope.owner : null
    };
    ui.notice.textContent = "";
    ui.memoryStatus.textContent = round.owner ? "" : "暂时无法确认档案归属，本轮练习不会记录。";
    startSentence();
  }

  // The journal already selected and verified one material. Share the normal
  // recall, hint, checking and attempt lifecycle, without opening setup.
  function startTarget(item,scope,onReturn,target) {
    if (!lifecycle || account !== scope.owner || getAccount() !== scope.owner || round) return false;
    selectSource(undefined,{activity:item.activity,onReturn,target});
    beginRound([item],scope);
    if (!memory) target.saveFailed = true;
    return true;
  }

  async function startRound() {
    if (load || suggestions || phase !== ui.setup) return;
    const controller = new AbortController();
    load = controller;
    const size = Number(ui.size.value);
    ui.start.disabled = true;
    ui.notice.textContent = "正在加载练习内容…";
    try {
      const { sentences, scope } = activity ? await loadReview(controller.signal)
        : await Promise.all([loadPracticeSentences(source, { signal: controller.signal }), readScope()])
          .then(([sentences, scope]) => ({ sentences, scope }));
      if (controller.signal.aborted) return;
      if (sourceOptions.personalOwner && scope?.owner !== sourceOptions.personalOwner) {
        selectSource();
        return;
      }
      if (!sentences.length) {
        const message = !activity ? "这组内容暂无可用的练习句子。" : !scope
          ? "暂时无法确认本机档案归属，请稍后再试。"
          : "目前没有适合这项练习的材料。可以先阅读、查词或收藏，也可以练习英文原句。";
        showSetup(message);
        return;
      }
      beginRound(selectPracticeRound(sentences, size),scope);
    } catch {
      if (!controller.signal.aborted) showSetup("练习内容加载失败，请重试。");
    } finally {
      if (load === controller) {
        load = undefined;
        ui.start.disabled = false;
      }
    }
  }

  function startRecall() {
    stopAudio();
    resetSentence();
    ui.prompt.textContent = round.sentences[round.index].chinese;
    show(ui.recall, false);
    answer.focus();
    updateFeedback();
  }

  function showReview(revealed = false) {
    if (phase !== ui.recall) return;
    saveMemory(revealed ? "revealed" : "matched");
    if (revealed) round.revealed++;
    else round.completed++;
    ui.roundMeter.value = round.completed + round.skipped + round.revealed;
    ui.reviewTitle.textContent = activity ? (revealed ? "对照目标答案" : "回忆成功")
      : (revealed ? "对照原句" : "默写完成，再听一遍");
    const { english, chinese, chunks = [], keywords = [] } = round.sentences[round.index];
    resetSentence();
    ui.reviewEnglish.textContent = english;
    ui.reviewChinese.textContent = chinese;
    renderWords(ui.reviewChunks, chunks);
    renderWords(ui.reviewKeywords, keywords);
    ui.next.textContent = sourceOptions.onReturn ? "返回词汇档案" : round.index + 1 === round.sentences.length ? "查看本轮结果" : (activity ? "下一题" : "学习下一句");
    show(ui.review);
    if (!activity) playAudio();
  }

  function renderFeedback(analysis) {
    const tokens = [];
    for (const step of analysis.alignment) {
      const word = analysis.wordStates[step.inputIndex];
      if (step.type === "deletion" ? !submitted : !word?.eligible) continue;
      if (tokens.length) tokens.push(" ");
      const span = root.ownerDocument.createElement("span");
      span.textContent = word?.text ?? "…";
      const label = { insertion: "多写", substitution: "与原句不同", deletion: "漏写" }[step.type];
      if (label) {
        span.dataset.difference = step.type;
        span.title = label;
        span.setAttribute("aria-label", word ? `${word.text}，${label}` : label);
      }
      tokens.push(span);
    }
    ui.feedback.replaceChildren(...tokens);
  }

  function getTarget() {
    return determineCurrentTarget(answer.value, round.sentences[round.index].english, {
      submitted, caretIndex: answer.selectionStart
    });
  }

  function updateFeedback(check = false) {
    if (phase !== ui.recall || composing || (activity && !check)) return;
    submitted ||= check;
    const analysis = analyzeInput(answer.value, round.sentences[round.index].english, {
      submitted, caretIndex: answer.selectionStart
    });
    if (check) rememberFirstCheck(analysis);
    if (activity) {
      if (analysis.complete) showReview();
      else if (answer.value.trim()) {
        const entered = normalizeSentence(answer.value);
        if (!reported.has(entered)) round.differences++;
        reported.add(entered);
        saveMemory();
        ui.feedbackStatus.textContent = "与目标表达不同。你可以继续作答或选择提示。";
      } else ui.feedbackStatus.textContent = "请先输入你的答案。";
      return;
    }
    if (analysis.complete) {
      showReview();
      return;
    }

    if (check && answer.value.trim()) {
      saveMemory();
      for (const issue of analysis.errors) {
        const token = analysis.tokens[issue.inputIndex]?.comparable ?? "";
        const key = JSON.stringify([issue.type, issue.inputIndex, issue.targetIndex, token]);
        if (!reported.has(key)) round.differences++;
        reported.add(key);
      }
    }
    ui.feedbackStatus.textContent = submitted ? "请对照标记后修改。" : "";
    renderFeedback(analysis);
    const target = getTarget();
    if (hint?.index !== target?.index) hint = null;
    ui.hint.disabled = !target;
    ui.hintReadout.textContent = hint ? getHint(target.word, hint.level) : "";
  }

  function useHint() {
    if (phase !== ui.recall || composing) return;
    if (activity) {
      const level = (hint?.level ?? 0) + 1;
      if (level > 2) return;
      hint = { level };
      const target = round.sentences[round.index].english;
      const groups = reviewLetterHint(target, level);
      ui.hintReadout.replaceChildren(...groups.map(letters => {
        const span = root.ownerDocument.createElement("span");
        span.textContent = letters;
        span.setAttribute("aria-label", `${letters.replaceAll("·", "")}，共 ${letters.length} 个字符`);
        return span;
      }));
      ui.hint.disabled = level === 2 || groups.join(" ") === reviewLetterHint(target, 2).join(" ");
      showHint(ui.hintReadout, ui.hint);
      round.hints++;
      if (memory) {
        memory.hintCount++;
        saveMemory();
      }
      return;
    }
    const target = getTarget();
    if (!target) return;
    const level = hint?.index === target.index ? hint.level + 1 : 1;
    if (level > 3) return;
    hint = { index: target.index, level };
    round.hints++;
    if (memory) {
      memory.hintCount++;
      saveMemory();
    }
    if (level === 3 && target.operation?.type !== "insertion") {
      const english = round.sentences[round.index].english;
      const range = submitted ? getCorrectionRange(answer.value, english, target) : null;
      const result = applyFullWordHint(answer.value, target.word, {
        caretIndex: answer.selectionStart, range
      });
      if (result.text.length <= answer.maxLength) {
        answer.value = result.text;
        answer.setSelectionRange(result.caretIndex, result.caretIndex);
      }
    }
    updateFeedback();
    if (ui.hintReadout.textContent) showHint(ui.hintReadout, ui.hint);
  }

  function showHint(hintRegion, control) {
    if ((control.hidden || control.disabled) && root.ownerDocument.activeElement === control) {
      answer.focus({ preventScroll: true });
    }
    hintRegion.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function contextHintText() {
    const item = round.sentences[round.index];
    return activity === "cloze" ? item.translation : item.context;
  }

  function showContextHint() {
    if (!activity || composing || phase !== ui.recall || ui.contextHint.hidden) return;
    ui.extraContext.textContent = contextHintText();
    ui.extraContext.lang = activity === "cloze" ? "zh-CN" : "en";
    ui.extraContext.hidden = false;
    if (root.ownerDocument.activeElement === ui.contextHint) answer.focus({ preventScroll: true });
    ui.contextHint.hidden = true;
    showHint(ui.extraContext, ui.contextHint);
    round.hints++;
    if (memory) {
      memory.usedContext = true;
      saveMemory();
    }
  }

  function endRound(manual = false) {
    if (!round) return;
    if (manual && (phase === ui.recall || phase === ui.study)) saveMemory("ended");
    stopAudio();
    resetSentence();
    ui.progress.hidden = true;
    ui.roundMeter.hidden = true;
    if (sourceOptions.onReturn) {
      memory = undefined;
      round = undefined;
      phase = undefined;
      sourceOptions.onReturn();
      return;
    }
    ui.completedCount.textContent = round.completed;
    ui.skippedCount.textContent = round.skipped;
    ui.revealCountRow.hidden = !round.revealed;
    ui.revealedCount.textContent = round.revealed;
    ui.remainingCount.textContent = round.sentences.length - round.completed - round.skipped - round.revealed;
    ui.differenceCount.textContent = round.differences;
    ui.hintCount.textContent = round.hints;
    round = undefined;
    memory = undefined;
    show(ui.summary);
  }

  function advance(skipped) {
    if (!round) return;
    if (skipped) {
      saveMemory("skipped");
      round.skipped++;
    }
    round.index++;
    if (round.index < round.sentences.length) startSentence();
    else endRound();
  }

  function selectSource(value, options = {}) {
    const { articleTitle, memorySource, reason } = options;
    const next = preparePracticeSource(value);
    source = next;
    sourceOptions = options;
    activity = options.activity;
    ui.memoryStatus.textContent = "";
    ui.recommendationReason.textContent = memorySource ? `${reason} · 可用 ${next.sentences.length} 句` : "";
    ui.recommendationReason.hidden = !memorySource;
    ui.defaultPractice.setAttribute("aria-pressed", source.kind === "builtin");
    ui.lookupRecommendations.setAttribute("aria-pressed", memorySource === "lookup");
    ui.retryRecommendations.setAttribute("aria-pressed", memorySource === "retry");
    for (const button of root.querySelectorAll("[data-review-mode]")) {
      button.setAttribute("aria-pressed", String(button.dataset.reviewMode === (activity || "sentence")));
    }
    ui.setupTitle.textContent = activity ? REVIEW_LABELS[activity] : "英文原句默写";
    ui.setupDescription.textContent = activity && options.personalOwner ? "根据这篇短文中的实际用法，回忆原文表达。" : activity ? reviewDescriptions[activity]
      : "先学习英文原句，再根据中文提示凭记忆写出来。检查结果以你刚学过的原句为准。";
    ui.sentenceOptions.hidden = Boolean(activity);
    ui.recallTitle.textContent = activity ? REVIEW_LABELS[activity] : "凭记忆写出原句";
    ui.answerLabel.textContent = activity ? "你的英文答案" : "英文原句";
    ui.replayRecall.textContent = activity ? "听目标答案" : "听原句";
    ui.reveal.textContent = activity ? "查看完整答案" : "查看原句";
    ui.skipRecall.textContent = activity ? "跳过这题" : "跳过这句";
    ui.sentenceInstructions.hidden = Boolean(activity);
    ui.revealCountLabel.textContent = activity ? "查看答案" : "查看原句";
    ui.roundSizeLabel.textContent = activity ? "每轮题数" : "每轮句数";
    for (const option of ui.size.options) option.textContent = `${option.value} ${activity ? "题" : "句"}`;
    const title = source.kind === "article" ? articleTitle : "";
    ui.articleTitle.textContent = title ? `文章来源 · ${title}` : "";
    ui.articleTitle.hidden = !title;
    ui.source.textContent = options.personalOwner ? "定制短文" : { lookup: "根据近期查词练习", retry: "温习困难句子" }[memorySource] ??
      { builtin: "随心练习 · 内置例句", sentences: "指定句集", article: "文章配套练习" }[source.kind];
    showSetup();
  }

  function mount() {
    if (lifecycle) return;
    lifecycle = new AbortController();
    const { signal } = lifecycle;
    account = getAccount();
    selectSource();
    const actions = {
      start: startRound, beginRecall: startRecall, check: () => updateFeedback(true),
      hint: useHint, contextHint: showContextHint, replayStudy: playAudio, replayRecall: playAudio, replayReview: playAudio,
      skipStudy: () => advance(true), skipRecall: () => advance(true), next: () => advance(false),
      reveal: () => { if (!composing) showReview(true); },
      lookupRecommendations: () => chooseRecommendations("lookup"),
      retryRecommendations: () => chooseRecommendations("retry"),
      defaultPractice: () => selectSource(),
      end: () => endRound(true), again: () => { showSetup(); ui.size.focus(); }
    };
    for (const [name, action] of Object.entries(actions)) {
      ui[name].addEventListener("click", action, { signal });
    }
    for (const button of root.querySelectorAll("[data-review-mode]")) {
      button.addEventListener("click", () => selectActivity(button.dataset.reviewMode), { signal });
    }
    for (const button of [ui.hint, ui.contextHint, ui.replayRecall, ui.check]) {
      button.addEventListener("pointerdown", event => {
        if (root.ownerDocument.activeElement === answer) event.preventDefault();
      }, { signal });
    }
    function observeAnswerInput() {
      if (memory && phase === ui.recall && answer.value.trim()) memory.answered = true;
      updateFeedback();
    }
    for (const field of [ui.answer, ui.shortAnswer]) {
      field.addEventListener("input", event => {
        if (!event.isComposing) observeAnswerInput();
      }, { signal });
      field.addEventListener("click", () => updateFeedback(), { signal });
      field.addEventListener("keyup", event => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) updateFeedback();
      }, { signal });
      field.addEventListener("compositionstart", () => { composing = true; }, { signal });
      field.addEventListener("compositionend", () => { composing = false; observeAnswerInput(); }, { signal });
      field.addEventListener("keydown", event => {
        if (event.isComposing || event.keyCode === 229 || composing) return;
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          updateFeedback(true);
        }
      }, { signal });
    }
    browser.addEventListener("lingoflow:auth-state", event => {
      const next = getAccount(event.detail);
      if (account === next) return;
      const hadFocus = root.contains(root.ownerDocument.activeElement);
      account = next;
      selectSource();
      ui.notice.textContent = "账号已变更，本轮已结束。";
      if (hadFocus) ui.start.focus();
    }, { signal });
    browser.addEventListener("pagehide", unmount, { signal });
  }

  function unmount({ discard = false } = {}) {
    if (!lifecycle) return;
    if (!discard && phase === ui.recall) saveMemory("interrupted");
    lifecycle.abort();
    lifecycle = undefined;
    selectSource();
  }

  function selectActivity(mode) {
    selectSource(undefined, { activity: Object.hasOwn(REVIEW_LABELS, mode) ? mode : undefined });
  }

  return { mount, unmount, selectSource, selectActivity, startTarget };
}
