const { test, expect } = require("./progress-strict-test");
const { installHarness, trapProgressNetwork } = require("./progress-transport-helpers");

const owner = { ownerId: "aaaa1111-aaaa-4aaa-8aaa-aaaaaaaaaaaa", bindingId: "product-binding" };

async function boot(page, ids) {
  if (!ids) ids = await page.evaluate(async owner => {
    const repo = LingoFlowSyncStateRepository, library = LingoFlowArticleLibrary;
    await repo.bindWorkspace(owner);
    const ids = [];
    for (const title of ["First product article", "Second product article"]) {
      const article = await library.createArticle({ title, content: Array.from({ length: 45 },
        (_, i) => "Paragraph " + i + ". A longer article for ordinary reading and restoring.").join("\n\n") });
      ids.push(article.id);
    }
    return ids;
  }, owner);
  await installHarness(page, { owner, articleId: ids[0] });
  await page.evaluate(async ({ ids, fresh }) => {
    const fixture = window.h;
    const { owner, repo, lib, epoch, resume } = fixture;
    fixture.ids = ids;
    fixture.argsFor = id => [owner.ownerId, owner.bindingId, id];
    fixture.movements = [];
    window.addEventListener("lingoflow:progress-movement-saved", event => fixture.movements.push(event.detail));
    if (fresh) {
      for (const id of ids) {
        const article = await lib.getArticle(id);
        const fp = await resume.fingerprintContent(article.content);
        await repo.bindArticleRemoteRevision(...fixture.argsFor(id), "revision:1", "a".repeat(64), "active",
          { articleRevision: "revision:1", readingEpoch: epoch, contentFingerprint: fp, lifecycle: "active" });
      }
      const bootstrap = await repo.beginArticleBootstrap(owner.ownerId, owner.bindingId);
      await fixture.raw("control", tx => tx.objectStore("control").put({ ...bootstrap.state,
        status: "complete", phase: "complete", finalCursor: "cursor:0", pendingCursor: null,
        pendingHasMore: false, issueCount: 0 }));
    }
    let generation = 1;
    window.LingoFlowArticleSyncApp = {
      getState: () => ({ status: "active", syncStatus: "synced" }),
      getResolutionContext: () => ({ status: "ready", owner: { ...owner }, generation }),
      isResolutionContextCurrent: context => context.generation === generation
    };
    fixture.changeScope = next => {
      Object.assign(owner, next);
      generation++;
      fixture.authEvent("authenticated", owner.ownerId);
    };
    fixture.movementFor = async (id, progress) => {
      const article = await lib.getArticle(id);
      return fixture.flow.writeRealMovement(id, resume.createCheckpoint({
        progress, paragraphIndex: Math.round(progress * 10)
      }, await resume.fingerprintContent(article.content)));
    };
    fixture.rows = {};
    fixture.requests = [];
    fixture.pushes = [];
    const receipts = new Map();
    fixture.attemptsFor = async id => (await repo.listProgressCloudAttempts(...fixture.argsFor(id))).attempts;
    fixture.addCloudRow = async (id, progress, paragraphIndex) => {
      const article = await lib.getArticle(id);
      fixture.rows[id] = { articleId: id, progress, paragraphIndex, revision: "revision:1", cursor: "cursor:1",
        parentReadingEpoch: epoch, contentFingerprint: await resume.fingerprintContent(article.content),
        serverUpdatedAt: "2026-12-01T00:00:00Z" };
    };
    let cursor = 10;
    fixture.advanceCloud = (id, progress) => {
      const previous = fixture.rows[id];
      fixture.rows[id] = { ...previous, progress, paragraphIndex: Math.round(progress * 10),
        revision: "revision:" + (Number(previous.revision.slice(9)) + 1), cursor: "cursor:" + ++cursor };
    };
    const original = window.fetch;
    window.fetch = async (url, init) => {
      const rpc = String(url).split("/").at(-1);
      if (!rpc.startsWith("lingoflow_progress_sync_")) return original(url, init);
      fixture.requests.push(rpc);
      const args = JSON.parse(init.body);
      if (rpc.endsWith("_inventory")) {
        const rows = Object.values(fixture.rows).sort((a, b) => a.articleId.localeCompare(b.articleId));
        return fixture.response({ status: "ready", rows, highWaterCursor: "cursor:" + cursor,
          nextArticleId: rows.at(-1)?.articleId || null, hasMore: false });
      }
      if (rpc.endsWith("_pull")) return fixture.response({ status: "ready", changes: [],
        nextCursor: args.p_after_cursor, hasMore: false });
      const request = args.p_mutation;
      fixture.pushes.push(request);
      const receipt = receipts.get(request.mutationId);
      if (receipt) {
        if (receipt.body !== init.body) throw new Error("Changed replay");
        return fixture.response(receipt.result);
      }
      if (fixture.dropArticle === request.articleId) throw new Error("Mock lost response");
      if (fixture.advanceOnPush === request.articleId) {
        fixture.advanceOnPush = null;
        fixture.advanceCloud(request.articleId, 0.72);
      }
      const previous = fixture.rows[request.articleId];
      if (previous ? previous.revision !== request.expectedProgressRevision : request.expectedState !== "absent") {
        return fixture.response({ status: "conflict", reason: "revision-mismatch",
          articleId: request.articleId, mutationId: request.mutationId,
          currentRevision: previous?.revision || null, currentCursor: previous?.cursor || null });
      }
      const row = { articleId: request.articleId, progress: request.progress, paragraphIndex: request.paragraphIndex,
        revision: "revision:" + (previous ? Number(previous.revision.slice(9)) + 1 : 1), cursor: "cursor:" + ++cursor,
        parentReadingEpoch: request.parentReadingEpoch, contentFingerprint: request.contentFingerprint,
        serverUpdatedAt: "2026-12-01T00:00:00Z" };
      fixture.rows[request.articleId] = row;
      const result = { status: "applied", mutationId: request.mutationId, ...row };
      receipts.set(request.mutationId, { body: init.body, result });
      if (fixture.loseReply === request.articleId) {
        fixture.loseReply = null;
        throw new Error("Mock lost the canonical receipt");
      }
      return fixture.response(result);
    };
    fixture.authEvent();
  }, { ids, fresh: !(await page.evaluate(() => Boolean(sessionStorage.getItem("product-booted")))) });
  await page.evaluate(() => sessionStorage.setItem("product-booted", "1"));
  return ids;
}

async function enable(page) {
  await page.click("#homeSettingsButton");
  await expect(page.locator("#progressSyncStatus")).toHaveText("已关闭");
  await expect(page.locator("#progressTrialSection")).toBeHidden();
  await page.locator("#progressSyncEnabled").check();
  await expect(page.locator("#progressSyncStatus")).toHaveText("已开启");
  await page.keyboard.press("Escape");
}

test.beforeEach(async ({ page }) => {
  await trapProgressNetwork(page);
  await page.goto("/");
});
test.afterEach(async ({ page }) => expect(page.__realProgress).toEqual([]));

test("ordinary opt-in sends only new reading on each article and isolates an unresolved upload", async ({ page }) => {
  const [first, second] = await boot(page);
  await page.evaluate(first => h.movementFor(first, 0.12), first);
  expect(await page.evaluate(() => h.requests)).toEqual([]);
  await enable(page);
  expect(await page.evaluate(() => h.pushes)).toEqual([]);
  await page.evaluate(async ({ first, second }) => {
    await h.movementFor(first, 0.2);
    await h.movementFor(second, 0.37);
  }, { first, second });
  await expect.poll(() => page.evaluate(({ first, second }) =>
    [first, second].map(id => LingoFlowProgressUploadApp.getState(id).status), { first, second }))
    .toEqual(["succeeded", "succeeded"]);
  await page.evaluate(async ({ first, second }) => {
    h.dropArticle = first;
    await h.movementFor(first, 0.27);
    await h.movementFor(second, 0.48);
  }, { first, second });
  await expect.poll(() => page.evaluate(first => LingoFlowProgressUploadApp.getState(first).status, first)).toBe("unknown");
  await expect.poll(() => page.evaluate(second => LingoFlowProgressUploadApp.getState(second).status, second)).toBe("succeeded");
  await page.evaluate(async first => openSavedArticle(first), first);
  await expect(page.locator("#progressSyncArticleNotice")).toBeVisible();
  await page.click("#progressSyncRecheck");
  await expect(page.locator("#progressSyncRecheck")).toBeEnabled();
  await page.click("#progressSyncLocalOnly");
  await expect(page.locator("#progressSyncArticleMessage")).toContainText("已暂停这篇文章的同步");
  await page.evaluate(async ({ first, second }) => {
    await h.movementFor(first, 0.75);
    await h.movementFor(second, 0.31);
  }, { first, second });
  await expect.poll(() => page.evaluate(second => h.rows[second]?.revision, second)).toBe("revision:3");
  const facts = await page.evaluate(async ({ first, second }) => ({
    requests: h.pushes.map(({ articleId, progress }) => [articleId, progress]),
    attempts: (await h.attemptsFor(first)).map(x => x.status).sort(),
    resume: (await h.lib.getArticle(first)).reading.resume.progress,
    second: h.rows[second].progress
  }), { first, second });
  expect(facts.requests.filter(([id]) => id === first)).toEqual([[first, 0.2], [first, 0.27]]);
  expect(facts.requests.filter(([id]) => id === second)).toEqual([[second, 0.37], [second, 0.48], [second, 0.31]]);
  expect(facts).toMatchObject({ attempts: ["may_have_sent", "succeeded"], resume: 0.75, second: 0.31 });
});

test("refresh and reauthentication reverify an ordinary workspace without inheriting an old permit", async ({ page }) => {
  const ids = await boot(page);
  await enable(page);
  await page.reload();
  await boot(page, ids);
  await expect(page.locator("#progressSyncStatus")).toHaveText("已开启");
  expect(await page.evaluate(() => h.pushes)).toEqual([]);
  const state = await page.evaluate(() => {
    const old = LingoFlowProgressSettings.capture(h.owner.ownerId, h.owner.bindingId);
    h.authEvent("signed-out");
    const revoked = !old();
    h.authEvent();
    return revoked;
  });
  expect(state).toBe(true);
  await expect(page.locator("#progressSyncStatus")).toHaveText("已开启");
  await page.evaluate(() => h.changeScope({ bindingId: "other-binding" }));
  await expect(page.locator("#progressSyncStatus")).toHaveText("已关闭");
  await page.evaluate(() => h.changeScope({ ownerId: "bbbb1111-bbbb-4bbb-8bbb-bbbbbbbbbbbb", bindingId: "other-account" }));
  await expect(page.locator("#progressSyncStatus")).toHaveText("已关闭");
  expect(await page.evaluate(() => h.pushes)).toEqual([]);
});

test("disable during final HTTP preflight revokes the ordinary article request while preserving local data", async ({ page }) => {
  const [first] = await boot(page);
  await enable(page);
  await page.click("#homeSettingsButton");
  await page.evaluate(first => {
    const repo = LingoFlowSyncStateRepository;
    let checks = 0;
    window.LingoFlowSyncStateRepository = { ...repo, prepareProgressCloudDispatch: async (...args) => {
      const prepared = await repo.prepareProgressCloudDispatch(...args);
      if (++checks === 2) await new Promise(resolve => { window.releaseFinalProgress = resolve; });
      return prepared;
    } };
    return h.movementFor(first, 0.2);
  }, first);
  await expect.poll(() => page.evaluate(() => typeof window.releaseFinalProgress)).toBe("function");
  await page.locator("#progressSyncEnabled").uncheck();
  await expect(page.locator("#progressSyncStatus")).toHaveText("已关闭");
  await page.evaluate(() => window.releaseFinalProgress());
  await page.evaluate(first => h.movementFor(first, 0.45), first);
  const result = await page.evaluate(async first => ({
    statuses: (await h.attemptsFor(first)).map(x => x.status),
    pushes: h.pushes.length, resume: (await h.lib.getArticle(first)).reading.resume.progress
  }), first);
  expect(result).toEqual({ statuses: ["may_have_sent"], pushes: 0, resume: 0.45 });
});

test("ordinary product restores a trusted cloud position without an upload echo", async ({ page }) => {
  const [first] = await boot(page);
  await page.evaluate(first => h.addCloudRow(first, 0.34, 4), first);
  await enable(page);
  await expect.poll(() => page.evaluate(first => h.repo.getProgressRemoteObservation(...h.argsFor(first))
    .then(value => value.observation.kind), first)).toBe("revision");
  await page.evaluate(first => openSavedArticle(first), first);
  await expect(page.locator("#readerLayout")).toHaveClass(/show/);
  await page.evaluate(() => {
    const metrics = getArticleReadingMetrics();
    window.scrollTo({ top: metrics.startY + metrics.scrollRange * 0.75, behavior: "instant" });
  });
  await page.waitForTimeout(850);
  const snapshot = await page.evaluate(async first => ({
    local: await h.lib.getProgressContext(first, h.owner, { initialize: false, includeCloudRestore: true }),
    sends: h.pushes.length, actions: h.movements.length
  }), first);
  expect(snapshot.local.article.reading.resume).toMatchObject({ progress: 0.34, paragraphIndex: 4 });
  expect(snapshot.local.cloudRestore.observation.revision).toBe("revision:1");
  expect(snapshot).toMatchObject({ sends: 0, actions: 0 });
  const delta = await page.evaluate(() => {
    const metrics = getArticleReadingMetrics();
    return metrics.startY + metrics.scrollRange * 0.56 - scrollY;
  });
  await page.mouse.move(600, 420);
  await page.mouse.wheel(0, delta);
  await expect.poll(() => page.evaluate(first => LingoFlowProgressUploadApp.getState(first).status, first)).toBe("succeeded");
  expect(await page.evaluate(() => h.pushes)).toHaveLength(1);
});

test("a reading save started before enabling cannot acquire the new grant when it finishes", async ({ page }) => {
  const [first] = await boot(page);
  await page.evaluate(first => {
    window.earlierMovement = LingoFlowProgressSettings.captureMovement(first);
  }, first);
  await enable(page);
  await page.evaluate(first => h.flow.writeRealMovement(first,
    h.resume.createCheckpoint({ progress: 0.23, paragraphIndex: 2 }, h.fp), null, window.earlierMovement), first);
  const pending = await page.evaluate(async first => ({
    resume: (await h.lib.getArticle(first)).reading.resume.progress,
    scheduler: LingoFlowProgressUploadApp.getState(first).status, pushes: h.pushes.length
  }), first);
  expect(pending).toEqual({ resume: 0.23, scheduler: "inactive", pushes: 0 });
  await page.evaluate(first => h.movementFor(first, 0.39), first);
  await expect.poll(() => page.evaluate(first => LingoFlowProgressUploadApp.getState(first).status, first)).toBe("succeeded");
  expect(await page.evaluate(() => h.pushes.map(mutation => mutation.progress))).toEqual([0.39]);
});

async function checkArticle(page, id) {
  await page.evaluate(id => openSavedArticle(id), id);
  await expect.poll(() => page.evaluate(() => LingoFlowProgressReaderState.capture().status)).toBe("ready");
  await expect(page.locator("#progressSyncArticleNotice")).toBeVisible();
  await page.click("#progressSyncRecheck");
}

async function confirmedConflict(page) {
  const [id] = await boot(page);
  await page.evaluate(id => h.addCloudRow(id, 0.32, 3), id);
  await enable(page);
  await page.evaluate(() => LingoFlowProgressReadApp.readNow());
  await page.evaluate(id => {
    h.advanceOnPush = id;
    return h.movementFor(id, 0.42);
  }, id);
  await expect.poll(() => page.evaluate(id => LingoFlowProgressUploadApp.getState(id).status, id)).toBe("terminal");
  await checkArticle(page, id);
  await expect(page.locator("#progressSyncComparison")).toContainText("本机 42.00%");
  await expect(page.locator("#progressSyncComparison")).toContainText("云端 72.00%");
  return id;
}

test("explicit unknown recovery reuses the original request and settles only the matching receipt", async ({ page }) => {
  const [id] = await boot(page);
  await enable(page);
  await page.evaluate(id => {
    h.loseReply = id;
    return h.movementFor(id, 0.26);
  }, id);
  await expect.poll(() => page.evaluate(id => LingoFlowProgressUploadApp.getState(id).status, id)).toBe("unknown");
  await checkArticle(page, id);
  await expect(page.locator("#progressSyncRecover")).toBeVisible();
  expect(await page.evaluate(() => h.pushes.length)).toBe(1);
  expect(await page.evaluate(async id => (await h.attemptsFor(id))[0].status, id)).toBe("may_have_sent");
  const direct = await page.evaluate(async id => {
    const { attemptId } = (await h.attemptsFor(id))[0];
    return h.flow.createCloudDispatcher({ fetchImpl: window.fetch.bind(window), requireCurrentParent: true,
      resolution: { ...h.owner, articleId: id, attemptId, kind: "receipt" } })(...h.argsFor(id), attemptId);
  }, id);
  expect(direct.reason).toBe("article-write-not-allowed");
  await page.click("#progressSyncRecover");
  await expect.poll(() => page.evaluate(async id => (await h.attemptsFor(id))[0].status, id)).toBe("succeeded");
  const result = await page.evaluate(async id => ({
    same: JSON.stringify(h.pushes[0]) === JSON.stringify(h.pushes[1]), count: h.pushes.length,
    revision: h.rows[id].revision, resume: (await h.lib.getArticle(id)).reading.resume.progress
  }), id);
  expect(result).toEqual({ same: true, count: 2, revision: "revision:1", resume: 0.26 });
});

test("keep the local position uses a fresh CAS and retains the prior conflict", async ({ page }) => {
  const id = await confirmedConflict(page);
  await page.click("#progressSyncKeepLocal");
  await expect.poll(() => page.evaluate(id => h.rows[id].revision, id)).toBe("revision:3");
  const result = await page.evaluate(async id => ({
    bases: h.pushes.map(item => item.expectedProgressRevision),
    history: (await h.attemptsFor(id)).map(item => [item.status, item.settlement?.resolution?.choice]),
    progress: h.rows[id].progress, actions: h.movements.length
  }), id);
  expect(result).toEqual({ bases: ["revision:1", "revision:2"],
    history: expect.arrayContaining([["terminal", "local"], ["succeeded", undefined]]), progress: 0.42, actions: 1 });
  await page.evaluate(id => h.movementFor(id, 0.61), id);
  await expect.poll(() => page.evaluate(id => h.rows[id].revision, id)).toBe("revision:4");
});

test("use the cloud position preserves Furthest and conflict history without a push or reading event", async ({ page }) => {
  const id = await confirmedConflict(page);
  const furthest = await page.evaluate(async id => (await h.lib.getArticle(id)).reading.progress, id);
  await page.click("#progressSyncUseCloud");
  await expect.poll(() => page.evaluate(async id => (await h.attemptsFor(id))[0].settlement.resolution?.choice, id)).toBe("cloud");
  await expect(page.locator("#progressSyncArticleNotice")).toBeHidden();
  const result = await page.evaluate(async id => ({
    reading: (await h.lib.getArticle(id)).reading, record: (await h.repo.getProgressDesired(...h.argsFor(id))).record,
    attempts: await h.attemptsFor(id), pushes: h.pushes.length, movements: h.movements.length
  }), id);
  expect(result).toMatchObject({ reading: { progress: furthest, resume: { progress: 0.72, paragraphIndex: 7 } },
    record: { confirmed: null }, attempts: [{ status: "terminal", reason: "revision-mismatch" }], pushes: 1, movements: 1 });
});

test("a new cloud revision before using the cloud position requires another review", async ({ page }) => {
  const id = await confirmedConflict(page);
  await page.evaluate(id => h.advanceCloud(id, 0.83), id);
  await page.click("#progressSyncUseCloud");
  await expect(page.locator("#progressSyncArticleMessage")).toContainText("已变化，请重新检查");
  const result = await page.evaluate(async id => ({
    local: (await h.lib.getArticle(id)).reading.resume.progress,
    terminal: (await h.attemptsFor(id))[0].settlement.resolution || null, pushes: h.pushes.length
  }), id);
  expect(result).toEqual({ local: 0.42, terminal: null, pushes: 1 });
});

test("a failed SyncDB archive can finish from the exact LibraryDB resolution proof", async ({ page }) => {
  const id = await confirmedConflict(page);
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function(value, ...args) {
      if (value.kind === "progress-conflict-choice") {
        IDBObjectStore.prototype.add = add;
        throw new Error("Mock interrupted conflict archive");
      }
      return add.call(this, value, ...args);
    };
  });
  await page.click("#progressSyncUseCloud");
  await expect(page.locator("#progressSyncArticleMessage")).toContainText("本机阅读记录已保留");
  const before = await page.evaluate(async id => {
    const context = await h.lib.getProgressContext(id, h.owner, { initialize: false, includeCloudRestore: true });
    return { fence: context.fence, resume: context.article.reading.resume, hasProof: Boolean(context.cloudRestore.conflictActionId) };
  }, id);
  expect(before).toMatchObject({ resume: { progress: 0.72 }, hasProof: true });
  await page.click("#progressSyncRecheck");
  await expect(page.locator("#progressSyncUseCloud")).toBeVisible();
  await expect(page.locator("#progressSyncKeepLocal")).toBeHidden();
  await page.click("#progressSyncUseCloud");
  await expect(page.locator("#progressSyncArticleNotice")).toBeHidden();
  const after = await page.evaluate(async id => {
    const context = await h.lib.getProgressContext(id, h.owner, { initialize: false });
    return { fence: context.fence, sends: h.pushes.length, movements: h.movements.length };
  }, id);
  expect(after).toEqual({ fence: before.fence, sends: 1, movements: 1 });
});

test("the server can reject a second conflict during keep-local without losing either position", async ({ page }) => {
  const id = await confirmedConflict(page);
  await page.evaluate(id => { h.advanceOnPush = id; }, id);
  await page.click("#progressSyncKeepLocal");
  await expect(page.locator("#progressSyncArticleMessage")).toContainText("已变化，请重新检查");
  const result = await page.evaluate(async id => ({
    latest: h.rows[id], local: (await h.lib.getArticle(id)).reading.resume.progress,
    conflicts: (await h.attemptsFor(id)).filter(item => item.status === "terminal" && !item.settlement.resolution).length,
    pushes: h.pushes.length
  }), id);
  expect(result).toMatchObject({ latest: { revision: "revision:3", progress: 0.72 }, local: 0.42, conflicts: 1, pushes: 2 });
});

for (const width of [1440, 390]) {
  test("Editions passive Reader overlays and return with sync enabled " + width, async ({ page }) => {
    const [id] = await boot(page);
    await enable(page);
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(id => openSavedArticle(id), id);
    const state = () => page.evaluate(async id => {
      const local = await h.lib.getProgressContext(id, h.owner, { initialize: false });
      return {
        reading: local.article.reading, fence: local.fence,
        desired: (await h.repo.getProgressDesired(...h.argsFor(id))).record,
        attempts: await h.attemptsFor(id), pushes: h.pushes.length, movements: h.movements.length
      };
    }, id);
    const before = await state();
    expect(before).toMatchObject({ desired:null, attempts:[], pushes:0, movements:0 });
    await page.locator("#article .word").first().click();
    await expect(page.locator("#wordCard")).toBeVisible();
    await page.locator("#closeCard").click();
    await page.locator(".readerPrimaryActions > button").click();
    await page.locator("#readerFontSizeQuick").selectOption("25");
    await page.locator("#readerLineHeightQuick").selectOption("2.4");
    await page.keyboard.press("Escape");
    await page.locator("#readerMoreMenu summary").click();
    await page.locator("#readerMoreMenu").getByRole("button",{ name:"设置", exact:true }).click();
    await expect(page.locator("#progressSyncEnabled")).toBeChecked();
    await page.keyboard.press("Escape");
    await page.locator(".readerBackButton").click();
    await expect(page.locator("#learningHome")).toBeVisible();
    await page.waitForTimeout(850);
    expect(await state()).toEqual(before);
  });
}
