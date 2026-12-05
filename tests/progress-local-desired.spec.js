const { test, expect } = require("./progress-strict-test");
const { openArticleImport } = require("./learning-space-support");

const owner = { ownerId: "progress-owner", bindingId: "progress-binding" };
// Exercise the actual native scrollbar, which headless Chromium hides by default.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("EnglishReaderDictionaryGuideDeferred", "1"));
  await page.goto("/");
  await page.evaluate(async binding => {
    await window.LingoFlowSyncStateRepository.bindWorkspace(binding);
    const original = window.LingoFlowSupabaseAuth;
    window.LingoFlowSupabaseAuth = { ...original,
      getState: () => ({ status: "authenticated", user: { id: binding.ownerId } }) };
  }, owner);
});

test("forward coalescing and backward reread use latest movement, never max", async ({ page }) => {
  const result = await page.evaluate(async binding => {
    const library = window.LingoFlowArticleLibrary;
    const resume = window.LingoFlowReadingResume;
    const progress = window.LingoFlowProgressLocalDesired;
    const repo = window.LingoFlowSyncStateRepository;
    const article = await library.createArticle({ content: "Progress movement test" });
    const fingerprint = await resume.fingerprintContent(article.content);
    const statuses = [];
    for (const value of [0.2, 0.4, 0.6, 0.8, 0.3]) {
      const target = resume.createCheckpoint({ progress: value, paragraphIndex: Math.round(value * 10) }, fingerprint);
      statuses.push((await progress.writeRealMovement(article.id, target,
        { progress: value, paragraphIndex: Math.round(value * 10) })).status);
    }
    const row = await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id);
    const saved = await library.getArticle(article.id);
    const outbox = await repo.listArticleMutations(binding.ownerId, binding.bindingId);
    return { statuses, row: row.record, reading: saved.reading,
      lastReadAtUnchanged: saved.lastReadAt === article.lastReadAt,
      articleOutbox: outbox.items.length };
  }, owner);
  expect(result.statuses).toEqual(Array(5).fill("confirmed"));
  expect(result.row.localSeq).toBe(5);
  expect(result.row.pending).toBeNull();
  expect(result.row.confirmed.checkpoint.progress).toBe(0.3);
  expect(result.reading.resume.progress).toBe(0.3);
  expect(result.reading.progress).toBe(0.8); // historical furthest remains separate
  expect(result.lastReadAtUnchanged).toBe(true);
  expect(result.articleOutbox).toBe(0);
});

test("Reader restore alone creates no desired; real scroll creates one without Article outbox", async ({ page }) => {
  const paragraphs = Array.from({ length: 48 }, (_, index) =>
    `Paragraph ${index + 1} has enough English words to make the reading position stable across lines. ` +
    `Only a real scroll after initial restore should create a durable Progress action.`);
  await openArticleImport(page);
  await page.locator("#inputText").fill(["Progress Reader", ...paragraphs].join("\n"));
  await page.getByRole("button", { name: "开始阅读", exact: true }).click();
  await expect(page.locator("#readerLayout")).toHaveClass(/show/);
  const articleId = await page.evaluate(async () =>
    (await window.LingoFlowArticleLibrary.listArticles())[0].id);
  await page.waitForTimeout(900);
  const before = await page.evaluate(async ({ binding, articleId }) =>
    window.LingoFlowSyncStateRepository.getProgressDesired(
      binding.ownerId, binding.bindingId, articleId), { binding: owner, articleId });
  expect(before.record).toBeNull();
  await page.mouse.move(600, 400);
  const delta = await page.evaluate(() => {
    const metrics = getArticleReadingMetrics();
    return metrics.startY + metrics.scrollRange * 0.42 - scrollY;
  });
  await page.mouse.wheel(0, delta);
  await expect.poll(async () => page.evaluate(async ({ binding, articleId }) => {
    const row = await window.LingoFlowSyncStateRepository.getProgressDesired(
      binding.ownerId, binding.bindingId, articleId);
    return row.record?.confirmed?.checkpoint?.progress || 0;
  }, { binding: owner, articleId }), { timeout: 4000 }).toBeGreaterThan(0.25);
  const outbox = await page.evaluate(async binding =>
    window.LingoFlowSyncStateRepository.listArticleMutations(
      binding.ownerId, binding.bindingId), owner);
  expect(outbox.items).toHaveLength(0);
});

test("ordinary B1/backup-style Resume writes never manufacture desired", async ({ page }) => {
  const result = await page.evaluate(async binding => {
    const library = window.LingoFlowArticleLibrary;
    const resume = window.LingoFlowReadingResume;
    const repo = window.LingoFlowSyncStateRepository;
    const article = await library.createArticle({ content: "Existing resume" });
    const fingerprint = await resume.fingerprintContent(article.content);
    const checkpoint = resume.createCheckpoint({ progress: 0.45, paragraphIndex: 3 }, fingerprint);
    await library.updateArticleReading(article.id, { resume: checkpoint });
    const row = await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id);
    await window.LingoFlowProgressLocalDesired.reconcile();
    const later = await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id);
    return { before: row.record, after: later.record };
  }, owner);
  expect(result).toEqual({ before: null, after: null });
});

async function openLayoutReader(page) {
  await page.setViewportSize({ width: 1280, height: 720 });
  const articleId = await page.evaluate(async binding => {
    const lib = LingoFlowArticleLibrary, resume = LingoFlowReadingResume;
    const article = await lib.createArticle({ title: "Layout-only restore", content:
      Array.from({ length: 36 }, (_, i) => `Paragraph ${i}: ` +
        "A quiet reader follows the English text across several lines without changing the saved position. ".repeat(4)).join("\n\n") });
    await lib.updateArticleReading(article.id, { resume: resume.createCheckpoint(
      { progress: 0.45, paragraphIndex: 16 }, await resume.fingerprintContent(article.content)) });
    await lib.getProgressContext(article.id, binding);
    await openSavedArticle(article.id);
    return article.id;
  }, owner);
  await expect.poll(() => page.evaluate(() => Boolean(readingProgressSession?.resumeBaseline))).toBe(true);
  return articleId;
}

function readLayoutReader(page, articleId) {
  return page.evaluate(async ({ binding, articleId }) => ({
    scrollY, viewport: [innerWidth, innerHeight],
    baselineReady: Boolean(readingProgressSession?.resumeBaseline),
    local: await LingoFlowArticleLibrary.getProgressContext(articleId, binding, { initialize: false }),
    desired: await LingoFlowSyncStateRepository.getProgressDesired(binding.ownerId, binding.bindingId, articleId)
  }), { binding: owner, articleId });
}

test("Reader layout: natural viewport clamp after restore is not a movement", async ({ page }, testInfo) => {
  const articleId = await openLayoutReader(page);
  const read = () => readLayoutReader(page, articleId);
  await page.waitForTimeout(850);
  const before = await read();
  expect(before.scrollY).toBeGreaterThan(0);
  expect(before.desired.record).toBeNull();
  const height = await page.evaluate(() => document.documentElement.scrollHeight + 200);
  await page.setViewportSize({ width: 1280, height });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(before.scrollY);
  await page.waitForTimeout(1000);
  const after = await read();
  await testInfo.attach("natural-viewport-clamp", { contentType: "application/json", body: Buffer.from(JSON.stringify({
    before: { scrollY: before.scrollY, viewport: before.viewport, resume: before.local.article.reading.resume,
      fence: before.local.fence, desired: before.desired.record },
    after: { scrollY: after.scrollY, viewport: after.viewport, resume: after.local.article.reading.resume,
      fence: after.local.fence, desired: after.desired.record }
  }, null, 2)) });
  expect(after.desired.record).toBeNull();
  expect(after.local.article.reading.resume).toEqual(before.local.article.reading.resume);
  expect(after.local.fence).toEqual(before.local.fence);
});

test("Reader passive: geometry-stable automatic and delayed restore scrolls preserve Resume, fence and furthest", async ({ page }) => {
  const articleId = await openLayoutReader(page);
  await page.waitForTimeout(850);
  const before = await readLayoutReader(page, articleId);
  expect(before.local.article.reading.progress).toBe(0);
  expect(before.desired.record).toBeNull();
  for (const progress of [0.7, 0.15]) {
    await page.evaluate(value => {
      const metrics = getArticleReadingMetrics();
      window.scrollTo({ top: metrics.startY + metrics.scrollRange * value, behavior: "auto" });
    }, progress);
    await page.waitForTimeout(850);
    const after = await readLayoutReader(page, articleId);
    expect(after.local.article.reading).toEqual(before.local.article.reading);
    expect(after.local.fence).toEqual(before.local.fence);
    expect(after.desired.record).toBeNull();
  }
});

test("Reader passive: a completed real wheel cannot authorize a later automatic scroll", async ({ page }) => {
  const articleId = await openLayoutReader(page);
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 300);
  await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed != null).toBe(true);
  await expect.poll(() => page.evaluate(() => readingProgressSession.readingInput)).toBeNull();
  const before = await readLayoutReader(page, articleId);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "auto" }));
  await page.waitForTimeout(850);
  const after = await readLayoutReader(page, articleId);
  expect(after.local.article.reading).toEqual(before.local.article.reading);
  expect(after.local.fence).toEqual(before.local.fence);
  expect(after.desired.record).toEqual(before.desired.record);
});

test("Reader input: trusted back-to-top keeps backward Resume and historical furthest", async ({ page }) => {
  const articleId = await openLayoutReader(page);
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 900);
  await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed != null).toBe(true);
  const before = await readLayoutReader(page, articleId);
  await expect(page.locator("#backToTop")).toHaveClass(/show/);
  await page.locator("#backToTop").click();
  await expect.poll(async () => (await readLayoutReader(page, articleId)).local.article.reading.resume.progress).toBeLessThan(0.1);
  const after = await readLayoutReader(page, articleId);
  expect(after.local.article.reading.progress).toBeGreaterThanOrEqual(before.local.article.reading.progress);
});

test("Reader input: PageDown with toolbar focus and backward Home still save", async ({ page }) => {
  const articleId = await openLayoutReader(page);
  await page.getByRole("button", { name: "打开阅读显示设置", exact: true }).focus();
  await page.keyboard.press("PageDown");
  await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed != null).toBe(true);
  const before = await readLayoutReader(page, articleId);
  await page.keyboard.press("Home");
  await expect.poll(async () => (await readLayoutReader(page, articleId)).local.article.reading.resume.progress).toBeLessThan(0.1);
  const after = await readLayoutReader(page, articleId);
  expect(after.local.article.reading.progress).toBeGreaterThanOrEqual(before.local.article.reading.progress);
});

test("Reader input: native scrollbar dragging still saves a movement", async ({ page }) => {
  await page.addStyleTag({ content: "html { overflow-y: scroll; } ::-webkit-scrollbar { width: 16px; }" });
  const articleId = await openLayoutReader(page);
  const position = await page.evaluate(() => {
    const root = document.documentElement;
    return { x: (innerWidth + root.clientWidth) / 2, gutter: innerWidth - root.clientWidth,
      y: (scrollY + innerHeight / 2) * innerHeight / root.scrollHeight };
  });
  expect(position.gutter).toBeGreaterThan(0);
  await page.mouse.move(position.x, position.y);
  await page.mouse.down();
  await page.mouse.move(position.x, position.y + 120, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed != null).toBe(true);
  await expect.poll(() => page.evaluate(() => readingProgressSession.readingInput)).toBeNull();
});

test.describe("Reader touch input", () => {
  test.use({ hasTouch: true });
  test("native touch scrolling still saves a real movement", async ({ page, context }) => {
    const articleId = await openLayoutReader(page);
    const before = await page.evaluate(() => calculateArticleReadingSnapshot().progress);
    const input = await context.newCDPSession(page);
    await input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 600, y: 560 }] });
    for (const y of [500, 440, 380, 320, 260]) {
      await input.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 600, y }] });
      await page.waitForTimeout(30);
    }
    await input.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await input.detach();
    await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed != null).toBe(true);
    const after = await readLayoutReader(page, articleId);
    expect(after.local.article.reading.resume.progress).toBeGreaterThan(before);
  });
});

test("Reader layout: resize does not discard a genuine movement waiting for debounce", async ({ page }) => {
  const articleId = await openLayoutReader(page);
  await page.mouse.move(600, 420);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => readingProgressSession.resumeDirty)).toBe(true);
  const expected = await page.evaluate(() => ({ ...readingProgressSession.resumeDesired }));
  await page.setViewportSize({ width: 1280,
    height: await page.evaluate(() => document.documentElement.scrollHeight + 200) });
  await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed?.checkpoint)
    .toMatchObject({ progress: expected.progress, paragraphIndex: expected.paragraphIndex });
  await page.waitForTimeout(900);
  const after = await readLayoutReader(page, articleId);
  expect(after.desired.record.localSeq).toBe(1);
  expect(after.local.article.reading.resume).toMatchObject({ progress: expected.progress, paragraphIndex: expected.paragraphIndex });
});

test("Reader layout: genuine wheel interrupts pending layout frames without losing its checkpoint", async ({ page }) => {
  const articleId = await openLayoutReader(page);
  await page.mouse.move(600, 420);
  // Hold only the existing layout-wait dependency in this isolated page.
  // The resize and wheel are still real browser input, not dispatchEvent.
  await page.evaluate(() => {
    window.originalLayoutWait = waitForReadingLayout;
    window.releaseLayout = [];
    waitForReadingLayout = () => new Promise(resolve => releaseLayout.push(resolve));
  });
  await page.setViewportSize({ width: 1250, height: 680 });
  await expect.poll(() => page.evaluate(() => readingProgressSession.resumeLayoutPending)).toBe(true);
  expect((await readLayoutReader(page, articleId)).desired.record).toBeNull();
  await page.mouse.wheel(0, 250);
  await expect.poll(async () => (await readLayoutReader(page, articleId)).desired.record?.confirmed != null).toBe(true);
  const saved = await readLayoutReader(page, articleId);
  await page.evaluate(() => {
    waitForReadingLayout = originalLayoutWait;
    releaseLayout.forEach(resolve => resolve());
  });
  await page.evaluate(() => waitForReadingLayout());
  const after = await readLayoutReader(page, articleId);
  expect(after.desired.record).toEqual(saved.desired.record);
  expect(after.local.article.reading.resume).toEqual(saved.local.article.reading.resume);
  expect(await page.evaluate(() => readingProgressSession.resumeMovementReference))
    .toMatchObject({ progress: saved.local.article.reading.resume.progress,
      paragraphIndex: saved.local.article.reading.resume.paragraphIndex });
});

test("crash reconciliation promotes applied pending, replays safe before, and is idempotent", async ({ page }) => {
  const result = await page.evaluate(async binding => {
    const library = window.LingoFlowArticleLibrary;
    const resume = window.LingoFlowReadingResume;
    const repo = window.LingoFlowSyncStateRepository;
    const progress = window.LingoFlowProgressLocalDesired;
    const article = await library.createArticle({ content: "Crash windows" });
    const fingerprint = await resume.fingerprintContent(article.content);
    const one = resume.createCheckpoint({ progress: 0.2, paragraphIndex: 2 }, fingerprint);
    const firstContext = await library.getProgressContext(article.id, binding);
    const first = await repo.prepareProgressMovement({ ...binding, articleId: article.id,
      beforeResume: null, target: one, scope: firstContext.scope,
      articleFence: firstContext.fence });
    await library.commitReadingResumeIfCurrent({ articleId: article.id,
      expectedContent: article.content, contentFingerprint: fingerprint,
      beforeResume: null, target: one, scope: firstContext.scope,
      expectedFence: firstContext.fence, action: first.pending });
    const afterFirst = await progress.reconcile();
    const two = resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, fingerprint);
    const secondContext = await library.getProgressContext(article.id, binding);
    const second = await repo.prepareProgressMovement({ ...binding, articleId: article.id,
      beforeResume: one, target: two, scope: secondContext.scope,
      articleFence: secondContext.fence });
    const afterSecond = await progress.reconcile();
    const again = await progress.reconcile();
    const row = await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id);
    const saved = await library.getArticle(article.id);
    return { first: first.status, second: second.status,
      afterFirst: afterFirst.results[0].status,
      afterSecond: afterSecond.results[0].status,
      again: again.results.length, row: row.record,
      resume: saved.reading.resume };
  }, owner);
  expect(result.first).toBe("prepared");
  expect(result.second).toBe("prepared");
  expect(result.afterFirst).toBe("confirmed");
  expect(result.afterSecond).toBe("confirmed");
  expect(result.again).toBe(0);
  expect(result.row.confirmed.checkpoint.progress).toBe(0.4);
  expect(result.row.pending).toBeNull();
  expect(result.resume.progress).toBe(0.4);
});

test("stale pending and fingerprint mismatch do not overwrite newer local Resume", async ({ page }) => {
  const result = await page.evaluate(async binding => {
    const library = window.LingoFlowArticleLibrary;
    const resume = window.LingoFlowReadingResume;
    const repo = window.LingoFlowSyncStateRepository;
    const progress = window.LingoFlowProgressLocalDesired;
    const article = await library.createArticle({ content: "Stale pending" });
    const fingerprint = await resume.fingerprintContent(article.content);
    const oldTarget = resume.createCheckpoint({ progress: 0.8, paragraphIndex: 8 }, fingerprint);
    const newer = resume.createCheckpoint({ progress: 0.3, paragraphIndex: 3 }, fingerprint);
    const firstContext = await library.getProgressContext(article.id, binding);
    await repo.prepareProgressMovement({ ...binding, articleId: article.id,
      beforeResume: null, target: oldTarget, scope: firstContext.scope,
      articleFence: firstContext.fence });
    await library.updateArticleReading(article.id, { resume: newer });
    const stale = await progress.reconcile();
    const afterStale = await library.getArticle(article.id);
    const row = await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id);
    const second = await library.createArticle({ content: "Before content edit" });
    const secondFingerprint = await resume.fingerprintContent(second.content);
    const secondContext = await library.getProgressContext(second.id, binding);
    await repo.prepareProgressMovement({ ...binding, articleId: second.id,
      beforeResume: null, scope: secondContext.scope, articleFence: secondContext.fence,
      target: resume.createCheckpoint({ progress: 0.5, paragraphIndex: 5 }, secondFingerprint) });
    await library.updateArticle(second.id, { content: "After content edit" });
    const mismatch = await progress.reconcile();
    const edited = await library.getArticle(second.id);
    return { stale: stale.results[0].status, current: afterStale.reading.resume.progress,
      quarantined: row.record.quarantined?.reason,
      mismatch: mismatch.results[0].status, editedResume: edited.reading.resume || null };
  }, owner);
  expect(result).toEqual({ stale: "blocked", current: 0.3,
    quarantined: "unknown-resume-change", mismatch: "blocked", editedResume: null });
});

test("out-of-order CAS rejects an older tab's stale expected Resume", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: "http://127.0.0.1:4173" });
  const a = await context.newPage();
  const b = await context.newPage();
  try {
    await a.goto("/");
    await b.goto("/");
    const article = await a.evaluate(() => window.LingoFlowArticleLibrary.createArticle({ content: "Two tabs" }));
    const fingerprint = await a.evaluate(content =>
      window.LingoFlowReadingResume.fingerprintContent(content), article.content);
    const input = { articleId: article.id, expectedContent: article.content,
      contentFingerprint: fingerprint, beforeResume: null };
    const fence = await a.evaluate(id => window.LingoFlowArticleLibrary.getProgressContext(id), article.id);
    input.scope = fence.scope;
    input.expectedFence = fence.fence;
    const newer = await b.evaluate(value => window.LingoFlowArticleLibrary.commitReadingResumeIfCurrent({
      ...value, target: window.LingoFlowReadingResume.createCheckpoint(
        { progress: 0.3, paragraphIndex: 3 }, value.contentFingerprint)
    }), input);
    const older = await a.evaluate(value => window.LingoFlowArticleLibrary.commitReadingResumeIfCurrent({
      ...value, target: window.LingoFlowReadingResume.createCheckpoint(
        { progress: 0.8, paragraphIndex: 8 }, value.contentFingerprint)
    }), input);
    expect(newer.status).toBe("committed");
    expect(older.status).toBe("unknown-resume-change");
    const saved = await a.evaluate(id => window.LingoFlowArticleLibrary.getArticle(id), article.id);
    expect(saved.reading.resume.progress).toBe(0.3);
  } finally {
    await context.close();
  }
});

test("new pending coalesces old intent without discarding confirmed desired", async ({ page }) => {
  const result = await page.evaluate(async binding => {
    const library = window.LingoFlowArticleLibrary;
    const resume = window.LingoFlowReadingResume;
    const repo = window.LingoFlowSyncStateRepository;
    const article = await library.createArticle({ content: "Pending coalescing" });
    const fingerprint = await resume.fingerprintContent(article.content);
    const target = value => resume.createCheckpoint({ progress: value,
      paragraphIndex: Math.round(value * 10) }, fingerprint);
    await window.LingoFlowProgressLocalDesired.writeRealMovement(article.id, target(0.2));
    const confirmed = (await repo.getProgressDesired(binding.ownerId, binding.bindingId,
      article.id)).record.confirmed.checkpoint.progress;
    const current = (await library.getArticle(article.id)).reading.resume;
    const context = await library.getProgressContext(article.id, binding);
    const first = await repo.prepareProgressMovement({ ...binding, articleId: article.id,
      beforeResume: current, target: target(0.4), scope: context.scope,
      articleFence: context.fence });
    const second = await repo.prepareProgressMovement({ ...binding, articleId: article.id,
      beforeResume: current, target: target(0.6), scope: context.scope,
      articleFence: context.fence });
    const row = (await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id)).record;
    const stale = await repo.settleProgressMovement(binding.ownerId, binding.bindingId,
      article.id, first.pending.actionId, "promote");
    return { confirmed, pending: row.pending.target.progress,
      seq: row.localSeq, stale: stale.status,
      secondSeq: second.pending.localSeq };
  }, owner);
  expect(result).toEqual({ confirmed: 0.2, pending: 0.6,
    seq: 3, stale: "superseded", secondSeq: 3 });
});

test("account switch isolates old owner's durable desired without wiping it", async ({ page }) => {
  const result = await page.evaluate(async binding => {
    const library = window.LingoFlowArticleLibrary;
    const resume = window.LingoFlowReadingResume;
    const repo = window.LingoFlowSyncStateRepository;
    const article = await library.createArticle({ content: "Preserve pending on switch" });
    const fingerprint = await resume.fingerprintContent(article.content);
    await window.LingoFlowProgressLocalDesired.writeRealMovement(article.id,
      resume.createCheckpoint({ progress: 0.35, paragraphIndex: 3 }, fingerprint));
    await window.LingoFlowProgressLocalDesired.prepareAccountSwitch();
    const replacement = await repo.replaceWorkspaceBinding({
      from: binding,
      to: { ownerId: "other-owner", bindingId: "other-binding" },
      accountLabel: "other@example.test"
    });
    const oldAccess = await repo.getProgressDesired(binding.ownerId, binding.bindingId, article.id);
    const newAccess = await repo.getProgressDesired("other-owner", "other-binding", article.id);
    const db = await repo.openDatabase();
    const tx = db.transaction("progressDesired", "readonly");
    const stored = await new Promise(resolve => {
      const request = tx.objectStore("progressDesired").get([
        binding.ownerId, binding.bindingId, article.id]);
      request.onsuccess = () => resolve(request.result);
    });
    return { replacement: replacement.status, oldAccess: oldAccess.status,
      newAccess: newAccess.record, physicallyRetained: stored?.confirmed?.checkpoint?.progress };
  }, owner);
  expect(result).toEqual({ replacement: "replaced",
    oldAccess: "blocked", newAccess: null, physicallyRetained: 0.35 });
});
