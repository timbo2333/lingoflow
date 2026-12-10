import {
  analyzeInput, applyFullWordHint, determineCurrentTarget, getCorrectionRange, getHint
} from "./lingotype-sentence-practice.mjs";
import { loadPracticeSentences, preparePracticeSource, selectPracticeRound } from "./lingotype-content.mjs";

export function createPracticePage(root, { speak, getAccount }) {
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
  let round;
  let phase;
  let submitted, composing, hint, audioHintUsed, reported;

  function stopAudio() {
    stopSpeech?.();
    stopSpeech = undefined;
    ui.audioNotice.textContent = "";
  }

  function playAudio() {
    stopAudio();
    stopSpeech = speak(round.sentences[round.index].english, () => {
      ui.audioNotice.textContent = "暂时无法播放，可以继续练习。";
    });
    if (stopSpeech && phase === ui.recall && !audioHintUsed) {
      round.hints++;
      audioHintUsed = true;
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
    ui.answer.value = "";
    ui.feedback.replaceChildren();
    ui.feedbackStatus.textContent = "";
    ui.hintReadout.textContent = "";
    submitted = false;
    composing = false;
    hint = null;
    audioHintUsed = false;
    reported = new Set();
  }

  function showSetup(message = "") {
    load?.abort();
    load = undefined;
    stopAudio();
    round = undefined;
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

  function startSentence() {
    stopAudio();
    resetSentence();
    const { english, chinese, chunks } = round.sentences[round.index];
    ui.studyEnglish.textContent = english;
    ui.studyChinese.textContent = chinese;
    renderWords(ui.studyChunks, chunks);
    ui.progress.textContent = `第 ${round.index + 1} 句 / 共 ${round.sentences.length} 句`;
    ui.progress.hidden = false;
    ui.roundMeter.max = round.sentences.length;
    ui.roundMeter.value = round.completed + round.skipped;
    ui.roundMeter.hidden = false;
    show(ui.study);
  }

  async function startRound() {
    if (load || phase !== ui.setup) return;
    const controller = new AbortController();
    load = controller;
    const size = Number(ui.size.value);
    ui.start.disabled = true;
    ui.notice.textContent = "正在加载练习内容…";
    try {
      const sentences = await loadPracticeSentences(source, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!sentences.length) {
        showSetup("这组内容暂无可用的练习句子。");
        return;
      }
      round = {
        sentences: selectPracticeRound(sentences, size),
        index: 0, completed: 0, skipped: 0, differences: 0, hints: 0
      };
      ui.notice.textContent = "";
      startSentence();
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
    ui.answer.focus();
    updateFeedback();
  }

  function showReview() {
    if (phase !== ui.recall) return;
    round.completed++;
    ui.roundMeter.value = round.completed + round.skipped;
    const { english, chinese, chunks, keywords } = round.sentences[round.index];
    resetSentence();
    ui.reviewEnglish.textContent = english;
    ui.reviewChinese.textContent = chinese;
    renderWords(ui.reviewChunks, chunks);
    renderWords(ui.reviewKeywords, keywords);
    ui.next.textContent = round.index + 1 === round.sentences.length ? "查看本轮结果" : "学习下一句";
    show(ui.review);
    playAudio();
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
    return determineCurrentTarget(ui.answer.value, round.sentences[round.index].english, {
      submitted, caretIndex: ui.answer.selectionStart
    });
  }

  function updateFeedback(check = false) {
    if (phase !== ui.recall || composing) return;
    submitted ||= check;
    const analysis = analyzeInput(ui.answer.value, round.sentences[round.index].english, {
      submitted, caretIndex: ui.answer.selectionStart
    });
    if (analysis.complete) {
      showReview();
      return;
    }

    if (check) {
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
    if (composing) return;
    const target = getTarget();
    if (!target) return;
    const level = hint?.index === target.index ? hint.level + 1 : 1;
    if (level > 3) return;
    hint = { index: target.index, level };
    round.hints++;
    if (level === 3 && target.operation?.type !== "insertion") {
      const english = round.sentences[round.index].english;
      const range = submitted ? getCorrectionRange(ui.answer.value, english, target) : null;
      const result = applyFullWordHint(ui.answer.value, target.word, {
        caretIndex: ui.answer.selectionStart, range
      });
      if (result.text.length <= ui.answer.maxLength) {
        ui.answer.value = result.text;
        ui.answer.setSelectionRange(result.caretIndex, result.caretIndex);
      }
    }
    updateFeedback();
  }

  function endRound() {
    stopAudio();
    resetSentence();
    ui.progress.hidden = true;
    ui.roundMeter.hidden = true;
    ui.completedCount.textContent = round.completed;
    ui.skippedCount.textContent = round.skipped;
    ui.remainingCount.textContent = round.sentences.length - round.completed - round.skipped;
    ui.differenceCount.textContent = round.differences;
    ui.hintCount.textContent = round.hints;
    round = undefined;
    show(ui.summary);
  }

  function advance(skipped) {
    if (skipped) round.skipped++;
    round.index++;
    if (round.index < round.sentences.length) startSentence();
    else endRound();
  }

  function selectSource(value, { articleTitle } = {}) {
    const next = preparePracticeSource(value);
    source = next;
    const title = source.kind === "article" ? articleTitle : "";
    ui.articleTitle.textContent = title ? `文章来源 · ${title}` : "";
    ui.articleTitle.hidden = !title;
    ui.source.textContent = { builtin: "内置例句", sentences: "指定句集", article: "文章配套练习" }[source.kind];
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
      hint: useHint, replayStudy: playAudio, replayRecall: playAudio, replayReview: playAudio,
      skipStudy: () => advance(true), skipRecall: () => advance(true), next: () => advance(false),
      end: endRound, again: () => { showSetup(); ui.size.focus(); }
    };
    for (const [name, action] of Object.entries(actions)) {
      ui[name].addEventListener("click", action, { signal });
    }
    for (const button of [ui.hint, ui.replayRecall, ui.check]) {
      button.addEventListener("pointerdown", event => {
        if (root.ownerDocument.activeElement === ui.answer) event.preventDefault();
      }, { signal });
    }
    ui.answer.addEventListener("input", event => {
      if (!event.isComposing) updateFeedback();
    }, { signal });
    ui.answer.addEventListener("click", () => updateFeedback(), { signal });
    ui.answer.addEventListener("keyup", event => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) updateFeedback();
    }, { signal });
    ui.answer.addEventListener("compositionstart", () => { composing = true; }, { signal });
    ui.answer.addEventListener("compositionend", () => { composing = false; updateFeedback(); }, { signal });
    ui.answer.addEventListener("keydown", event => {
      if (event.isComposing || event.keyCode === 229 || composing) return;
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        updateFeedback(true);
      }
    }, { signal });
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

  function unmount() {
    if (!lifecycle) return;
    lifecycle.abort();
    lifecycle = undefined;
    selectSource();
  }

  return { mount, unmount, selectSource };
}
