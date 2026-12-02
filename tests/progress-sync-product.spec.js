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
    fixture.attemptsFor = async id => (await repo.listProgressCloudAttempts(...fixture.argsFor(id))).attempts;
    fixture.addCloudRow = async (id, progress, paragraphIndex) => {
      const article = await lib.getArticle(id);
      fixture.rows[id] = { articleId: id, progress, paragraphIndex, revision: "revision:1", cursor: "cursor:1",
        parentReadingEpoch: epoch, contentFingerprint: await resume.fingerprintContent(article.content),
        serverUpdatedAt: "2026-12-01T00:00:00Z" };
    };
    let cursor = 10;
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
      if (fixture.dropArticle === request.articleId) throw new Error("Mock lost response");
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
      return fixture.response({ status: "applied", mutationId: request.mutationId, ...row });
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
    attempts: (await h.attemptsFor(first)).map(x => x.status),
    resume: (await h.lib.getArticle(first)).reading.resume.progress,
    second: h.rows[second].progress
  }), { first, second });
  expect(facts.requests.filter(([id]) => id === first)).toEqual([[first, 0.2], [first, 0.27]]);
  expect(facts.requests.filter(([id]) => id === second)).toEqual([[second, 0.37], [second, 0.48], [second, 0.31]]);
  expect(facts).toMatchObject({ attempts: ["succeeded", "may_have_sent"], resume: 0.75, second: 0.31 });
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
