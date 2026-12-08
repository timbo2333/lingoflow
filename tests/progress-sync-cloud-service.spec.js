const { test, expect } = require("./progress-strict-test");
const { installHarness, trapProgressNetwork } = require("./progress-transport-helpers");

test.beforeEach(async ({ page }, testInfo) => {
  await trapProgressNetwork(page);
  await page.goto("/");
  if (!/^(Progress read:|Progress create:|Progress auto:|Progress restore:)/.test(testInfo.title)) {
    await installHarness(page);
    // Explicit opt-in for this isolated mock Article only; production has no default.
    await page.evaluate(() => localStorage.setItem(
      LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY, h.article.id));
  }
});
test.afterEach(async ({ page }) => expect(page.__realProgress, "Zero real Progress endpoint calls").toEqual([]));

test("Progress auto: reader diagnostics bypass the legacy trial UI URL on reload", async ({ page }) => {
  let legacyRequests = 0;
  await page.route(url => url.pathname === "/js/progress-sync-trial-ui.js" && !url.search, route => {
    legacyRequests++;
    // Model a stale asset that predates the diagnostics wiring at the old URL.
    return route.fulfill({ contentType: "application/javascript", body: "window.LingoFlowProgressTrialUI = { refresh() {} };" });
  });
  await page.reload();
  expect(legacyRequests).toBe(0);
  const startup = await page.evaluate(() => ({
    runtime: LingoFlowProgressDiagnostics.getView().runtime?.version,
    readerOpened: Boolean(readingProgressSession),
    assetVersions: [...document.scripts].map(script => new URL(script.src || location.href)).filter(url =>
      ["/js/progress-sync-diagnostics.js", "/js/progress-sync-trial-ui.js", "/js/main.js"].includes(url.pathname)
    ).map(url => url.searchParams.get("v"))
  }));
  expect(startup).toEqual({ runtime: "reader-passive-input-v1", readerOpened: false,
    assetVersions: ["progress-diagnostic-selection-v1", "progress-diagnostic-selection-v1", "learning-reader-settings-v1"] });
});

test("Progress auto: reader diagnostics stay disabled when the trial UI script fails to load", async ({ page }) => {
  await page.route(url => url.pathname === "/js/progress-sync-trial-ui.js", route => route.abort());
  await page.reload();
  expect(await page.evaluate(() => LingoFlowProgressDiagnostics.getView().runtime?.version)).toBe("reader-passive-input-v1");
  await expect(page.locator("#progressReaderVersion")).toContainText("本地阅读诊断尚未就绪");
  await expect(page.locator("#progressReaderBefore")).toBeDisabled();
  await expect(page.locator("#progressReaderAfter")).toBeDisabled();
});

test("loading/creating is lazy; default identity API has no HTTP implementation or automatic callers", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    const created = h.flow.createCloudDispatcher();
    for (const type of ["online", "focus", "visibilitychange", "pagehide"]) window.dispatchEvent(new Event(type));
    const before = await h.snapshot();
    const result = await h.flow.dispatchProgressCloudAttempt(...h.args, attempt.attemptId);
    return { result, auth: h.authState.calls, calls: h.calls, before, after: await h.snapshot(), type: typeof created };
  });
  expect(result.result.reason).toBe("transport-not-configured");
  expect(result.auth).toBe(0);
  expect(result.calls).toEqual([]);
  expect(result.after).toEqual(result.before);
  expect(result.type).toBe("function");
});

test("write scope: dispatcher and direct Cloud Service cannot bypass a missing allowlist", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    localStorage.removeItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY);
    const before = await h.snapshot();
    const dispatched = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
    let directCalls = 0;
    const service = LingoFlowProgressSyncCloudService.create({ fetchImpl: () => { directCalls++; } });
    const direct = await service.dispatch(...h.args, attempt.attemptId, () => true, new AbortController().signal);
    return { dispatched, direct, directCalls, calls: h.calls, auth: h.authState.calls,
      before, after: await h.snapshot() };
  });
  expect(result.dispatched.reason).toBe("article-write-not-allowed");
  expect(result.direct.reason).toBe("article-write-not-allowed");
  expect(result.directCalls).toBe(0); expect(result.calls).toEqual([]); expect(result.auth).toBe(0);
  expect(result.after).toEqual(result.before);
});

for (const entry of ["dispatcher", "service"]) for (const hook of ["verifiedHook", "sessionHook"]) {
  test(`write scope: ${entry} rechecks a revoked Article ID after ${hook}`, async ({ page }) => {
    const result = await page.evaluate(async ({ entry, hook }) => {
      const attempt = await h.sent(), before = await h.snapshot();
      h.authState[hook] = async () => localStorage.setItem(
        LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY, "article:other");
      let directCalls = 0;
      const service = LingoFlowProgressSyncCloudService.create({ fetchImpl: () => { directCalls++; } });
      const result = entry === "service"
        ? await service.dispatch(...h.args, attempt.attemptId, () => true, new AbortController().signal)
        : await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
      return { result, directCalls, calls: h.calls, before, after: await h.snapshot() };
    }, { entry, hook });
    expect(result.result.reason).toBe("article-write-not-allowed");
    expect(result.directCalls).toBe(0); expect(result.calls).toEqual([]);
    expect(result.after).toEqual(result.before);
  });
}

test("write scope: revocation after final repository await still prevents HTTP", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent(), before = await h.snapshot();
    let reads = 0;
    window.LingoFlowSyncStateRepository = { ...h.repo, prepareProgressCloudDispatch: async (...args) => {
      const value = await h.repo.prepareProgressCloudDispatch(...args);
      if (++reads === 2) localStorage.removeItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY);
      return value;
    } };
    const result = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
    return { result, reads, calls: h.calls, before, after: await h.snapshot() };
  });
  expect(result.reads).toBe(2); expect(result.result.reason).toBe("article-write-not-allowed");
  expect(result.calls).toEqual([]); expect(result.after).toEqual(result.before);
});

test("write scope: frozen request Article ID cannot differ from the allowed dispatch Article", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    window.LingoFlowSyncStateRepository = { ...h.repo, prepareProgressCloudDispatch: async () => ({
      status: "sendable", cloudMutationId: attempt.cloudMutationId,
      immutableRequest: { ...attempt.request, articleId: "article:other" }
    }) };
    const result = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
    return { result, calls: h.calls };
  });
  expect(result.result.reason).toBe("article-write-not-allowed"); expect(result.calls).toEqual([]);
});

for (const progress of [0, 1, 0.3]) {
  test(`fixed wire ${progress}: clone/JSON/reversed keys/repeated dispatch/2 reloads remain byte-identical`, async ({ page }) => {
    const initial = await page.evaluate(async progress => {
      const attempt = await h.sent(progress);
      const permission = await h.repo.prepareProgressCloudDispatch(...h.args, attempt.attemptId);
      await h.alter(attempt, value => {
        value.request = Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(structuredClone(value.request)))).reverse());
      });
      const dispatch = h.dispatcher(() => h.response(null, 503));
      await dispatch(...h.args, attempt.attemptId);
      await dispatch(...h.args, attempt.attemptId);
      return { attempt, fixture: { owner: h.owner, articleId: h.article.id }, calls: h.calls,
        frozen: Object.isFrozen(permission.immutableRequest) && Object.isFrozen(permission) };
    }, progress);
    const bodies = initial.calls.map(item => item.body);
    for (let reload = 0; reload < 2; reload++) {
      await page.reload();
      await installHarness(page, initial.fixture);
      bodies.push(await page.evaluate(async attemptId => {
        await h.dispatcher(() => h.response(null, 503))(...h.args, attemptId);
        return h.calls[0].body;
      }, initial.attempt.attemptId));
    }
    expect(new Set(bodies).size).toBe(1);
    expect(initial.frozen).toBe(true);
    const envelope = JSON.parse(bodies[0]);
    expect(Object.keys(envelope)).toEqual(["p_expected_owner_id", "p_mutation"]);
    expect(Object.keys(envelope.p_mutation)).toEqual(["mutationId", "articleId", "expectedState",
      "expectedProgressRevision", "parentReadingEpoch", "contentFingerprint", "progress", "paragraphIndex"]);
    expect(envelope.p_mutation).toEqual(initial.attempt.request);
    expect(envelope.p_expected_owner_id).toBe(initial.fixture.owner.ownerId);
    expect(envelope.p_mutation.progress).toBe(progress);
    expect(initial.calls.every(call => call.method === "POST" && call.url.endsWith("/rpc/lingoflow_progress_sync_push"))).toBe(true);
  });
}

for (const bad of ["null-paragraph", "int32-overflow", "absent", "extra-field", "coerced-progress", "revision-overflow", "bad-provenance"]) {
  test(`malformed/forged CREATE request ${bad} never sends or fills defaults`, async ({ page }) => {
    const result = await page.evaluate(async bad => {
      const attempt = await h.sent();
      await h.alter(attempt, value => {
        if (bad === "null-paragraph") value.request.paragraphIndex = null;
        if (bad === "int32-overflow") value.request.paragraphIndex = 2147483648;
        if (bad === "absent") value.request.expectedState = "absent";
        if (bad === "extra-field") value.request.wireMutation = {};
        if (bad === "coerced-progress") value.request.progress = "0.3";
        if (bad === "revision-overflow") {
          value.request.expectedProgressRevision = "revision:9223372036854775808";
          value.sourceCausalBase.revision = value.request.expectedProgressRevision;
        }
        if (bad === "bad-provenance") value.sourceFence.action.actionId = crypto.randomUUID();
      });
      const before = await h.snapshot();
      const result = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
      return { result, calls: h.calls, before, after: await h.snapshot() };
    }, bad);
    expect(result.calls).toEqual([]);
    expect(result.result.status).not.toBe("received");
    expect(result.after).toEqual(result.before);
  });
}

test("int32 maximum is serialized exactly", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent(0.3, 2147483647);
    await h.dispatcher(() => h.response(null, 500))(...h.args, attempt.attemptId);
    return JSON.parse(h.calls[0].body).p_mutation.paragraphIndex;
  });
  expect(result).toBe(2147483647);
});

for (const status of ["awaiting_postflight", "prepared", "blocked_before_dispatch", "superseded", "terminal", "succeeded"]) {
  test(`${status} cannot dispatch; only reserve creates may_have_sent`, async ({ page }) => {
    const result = await page.evaluate(async status => {
      const attempt = await h.sent();
      if (status === "succeeded") await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId, h.success(attempt));
      else if (status === "terminal") await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId,
        { status: "conflict", reason: "revision-mismatch", mutationId: attempt.cloudMutationId,
          articleId: attempt.articleId, currentRevision: "revision:12", currentCursor: "cursor:12" });
      else await h.alter(attempt, value => { value.status = status;
        value.reason = ["blocked_before_dispatch", "superseded"].includes(status) ? "test-block" : null; });
      const before = await h.snapshot();
      const result = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
      return { result, calls: h.calls, before, after: await h.snapshot() };
    }, status);
    expect(result.calls).toEqual([]);
    expect(result.after).toEqual(result.before);
    expect(result.result.status).not.toBe("succeeded");
  });
}

for (const reason of ["mutation-id-reuse", "same-id-wrong-payload", "owner-context-mismatch", "canonical-contradiction", "local-authority-contradiction", "legacy-attention"]) {
  test(`${reason} attention is not retry permission`, async ({ page }) => {
    const result = await page.evaluate(async reason => {
      const attempt = await h.sent();
      if (reason === "canonical-contradiction") {
        await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId, h.success(attempt));
        await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId,
          { ...h.success(attempt), revision: "revision:12", cursor: "cursor:12" });
      } else {
        await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId,
          reason === "mutation-id-reuse" ? { status: "rejected", reason, mutationId: attempt.cloudMutationId, articleId: attempt.articleId }
            : reason === "owner-context-mismatch" ? { status: "rejected", reason }
              : reason === "same-id-wrong-payload" ? { ...h.success(attempt), progress: 0.8 }
                : { ...h.success(attempt), mutationId: crypto.randomUUID() });
        if (reason === "legacy-attention") await h.alter(attempt, value => { delete value.settlement.facts; });
        if (reason === "local-authority-contradiction") await h.raw("progressRemoteObservations", tx => {
          tx.objectStore("progressRemoteObservations").put({ ...h.owner, articleId: h.article.id, kind: "invalid" });
        });
      }
      const before = await h.snapshot();
      const result = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
      return { result, calls: h.calls, before, after: await h.snapshot() };
    }, reason);
    expect(result.calls).toEqual([]);
    expect(result.after).toEqual(result.before);
  });
}

for (const flaw of ["wrong-owner", "wrong-binding", "missing-attempt", "scope-occupied", "workspace-transition"]) {
  test(`${flaw} gate refuses before auth/network`, async ({ page }) => {
    const result = await page.evaluate(async flaw => {
      const attempt = await h.sent();
      const args = [...h.args, attempt.attemptId];
      if (flaw === "wrong-owner") args[0] = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
      if (flaw === "wrong-binding") args[1] = "other-binding";
      if (flaw === "missing-attempt") args[3] = crypto.randomUUID();
      if (flaw === "scope-occupied") await h.raw("progressCloudAttempts", tx => {
        const duplicate = structuredClone(attempt); duplicate.status = "may_have_sent";
        duplicate.attemptId = crypto.randomUUID(); duplicate.cloudMutationId = crypto.randomUUID();
        duplicate.request.mutationId = duplicate.cloudMutationId;
        tx.objectStore("progressCloudAttempts").put(duplicate);
      });
      if (flaw === "workspace-transition") window.LingoFlowArticleLibrary = { ...h.lib, getWorkspaceTransition: async () => ({ status: "prepared" }) };
      const before = await h.snapshot();
      const result = await h.dispatcher(() => { throw new Error("must not send"); })(...args);
      return { result, calls: h.calls, auth: h.authState.calls, before, after: await h.snapshot() };
    }, flaw);
    expect(result.calls).toEqual([]);
    expect(result.auth).toBe(0);
    expect(result.after).toEqual(result.before);
  });
}

for (const failure of ["fetch-reject", "500", "503", "429", "400", "401", "403", "malformed-json", "unknown-status", "auth-rejection"]) {
  test(`${failure}: one HTTP only and zero durable settlement`, async ({ page }) => {
    const result = await page.evaluate(async failure => {
      const attempt = await h.sent();
      const before = await h.snapshot();
      const result = await h.dispatcher(() => {
        if (failure === "fetch-reject") throw new Error("mock network");
        if (failure === "malformed-json") return { status: 200, json: async () => { throw new Error("mock JSON"); } };
        if (failure === "unknown-status") return h.response({ status: "unknown" });
        if (failure === "auth-rejection") return h.response({ status: "rejected", reason: "authentication-required" });
        return h.response(null, Number(failure));
      })(...h.args, attempt.attemptId);
      return { result, before, after: await h.snapshot(), calls: h.calls.length };
    }, failure);
    expect(result.calls).toBe(1);
    expect(result.after).toEqual(result.before);
    expect(result.result.status).toBe(["401", "403", "auth-rejection"].includes(failure) ? "auth-paused" : "unknown");
  });
}

for (const phase of ["auth", "fetch", "body"]) {
  test(`deadline during ${phase}: late continuation cannot fetch/settle`, async ({ page }) => {
    const result = await page.evaluate(async phase => {
      const attempt = await h.sent();
      const before = await h.snapshot();
      let release;
      const stalled = new Promise(resolve => { release = resolve; });
      if (phase === "auth") h.authState.verifiedHook = () => stalled;
      let aborted = false;
      const result = await h.dispatcher(async init => {
        init.signal.addEventListener("abort", () => { aborted = true; });
        if (phase === "fetch") await stalled;
        return { status: 200, json: async () => { if (phase === "body") await stalled; return h.success(attempt); } };
      }, 150)(...h.args, attempt.attemptId);
      release();
      await new Promise(resolve => setTimeout(resolve, 50));
      return { result, before, after: await h.snapshot(), calls: h.calls.length, aborted };
    }, phase);
    expect(result.result).toEqual({ status: "unknown", reason: "deadline-exceeded" });
    expect(result.calls).toBe(phase === "auth" ? 0 : 1);
    if (phase !== "auth") expect(result.aborted).toBe(true);
    expect(result.after).toEqual(result.before);
  });
}

for (const status of ["applied", "unchanged"]) {
  test(`${status} delegates ordinary settlement; no Article side effects`, async ({ page }) => {
    const result = await page.evaluate(async status => {
      // An unchanged server response keeps its revision only when the server's
      // existing checkpoint already matches the request. Do not fabricate a
      // same-revision/different-checkpoint observation contradiction.
      if (status === "unchanged") await h.raw("progressRemoteObservations", tx => {
        const store = tx.objectStore("progressRemoteObservations"); const get = store.get(h.args);
        get.onsuccess = () => store.put({ ...get.result, checkpoint: { progress: 0.3, paragraphIndex: 3 } });
      });
      const attempt = await h.sent();
      const before = await h.snapshot();
      const result = await h.dispatcher(() => h.response(h.success(attempt, status)))(...h.args, attempt.attemptId);
      const after = await h.snapshot();
      return { result, before, after, observation: await h.repo.getProgressRemoteObservation(...h.args),
        coverage: await h.flow.evaluateLatestLocalCloudCoverage(...h.args), calls: h.calls.length };
    }, status);
    expect(result.result.status).toBe("succeeded");
    expect(result.result.resultStatus).toBe(status);
    expect(result.observation.observation.revision).toBe(status === "applied" ? "revision:11" : "revision:10");
    expect(result.calls).toBe(1);
    expect(result.after.article).toEqual(result.before.article);
    expect(result.after.records.articleOutbox).toEqual(result.before.records.articleOutbox);
    expect(result.after.records.articleSidecars).toEqual(result.before.records.articleSidecars);
    expect(result.after.records.progressDesired[0].confirmed).toBeNull();
    expect(result.coverage.status).toBe("covered");
  });
}

for (const reason of ["revision-mismatch", "parent-not-ready", "parent-epoch-mismatch", "fingerprint-mismatch", "article-deleted", "mutation-id-reuse"]) {
  test(`valid ${reason} uses existing reason-specific settlement only`, async ({ page }) => {
    const result = await page.evaluate(async reason => {
      const attempt = await h.sent();
      const before = await h.snapshot();
      const raw = reason === "revision-mismatch" ? { status: "conflict", reason, mutationId: attempt.cloudMutationId,
        articleId: attempt.articleId, currentRevision: "revision:12", currentCursor: "cursor:12" }
        : { status: "rejected", reason, mutationId: attempt.cloudMutationId, articleId: attempt.articleId };
      const result = await h.dispatcher(() => h.response(raw))(...h.args, attempt.attemptId);
      return { result, before, after: await h.snapshot(), calls: h.calls.length };
    }, reason);
    expect(result.result.status).toBe(reason === "mutation-id-reuse" ? "settlement_attention" : "terminal");
    expect(result.result.reason).toBe(reason);
    expect(result.calls).toBe(1);
    expect(result.after.records.progressRemoteObservations).toEqual(result.before.records.progressRemoteObservations);
    expect(result.after.records.progressDesired).toEqual(result.before.records.progressDesired);
    expect(result.after.article).toEqual(result.before.article);
    expect(result.after.records.articleOutbox).toEqual(result.before.records.articleOutbox);
    expect(result.after.records.articleSidecars).toEqual(result.before.records.articleSidecars);
    if (["parent-not-ready", "parent-epoch-mismatch", "fingerprint-mismatch", "article-deleted"].includes(reason)) {
      expect(result.after.records.progressCloudAttempts[0].settlement.parentRejection.rejectionEventOrdinal).toBeGreaterThan(0);
    }
  });
}

test("attention recovery same ID/body, no state rewind; newer confirmed/pending/localSeq survive", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    const first = h.dispatcher(() => h.response({ ...h.success(attempt), articleId: "wrong-response-id" }));
    const uncertain = await first(...h.args, attempt.attemptId);
    await h.movement(0.7);
    const context = await h.lib.getProgressContext(h.article.id, h.owner);
    await h.repo.prepareProgressMovement({ ...h.owner, articleId: h.article.id,
      target: h.resume.createCheckpoint({ progress: 0.8, paragraphIndex: 8 }, h.fp),
      beforeResume: context.article.reading.resume, articleFence: context.fence, scope: context.scope });
    const before = await h.repo.getProgressDesired(...h.args);
    const retry = h.dispatcher(async () => {
      const stored = await h.repo.getProgressCloudAttempt(...h.args, attempt.attemptId);
      if (stored.attempt.status !== "settlement_attention") throw new Error("attention was rewound");
      return h.response(h.success(attempt));
    });
    const recovered = await retry(...h.args, attempt.attemptId);
    return { uncertain, recovered, before, after: await h.repo.getProgressDesired(...h.args), calls: h.calls,
      attempts: await h.repo.listProgressCloudAttempts(...h.args) };
  });
  expect(result.uncertain.status).toBe("settlement_attention");
  expect(result.recovered.status).toBe("succeeded");
  expect(result.recovered.localCoverageAtSettlement).toBe("advanced");
  expect(result.after).toEqual(result.before);
  expect(result.calls[1].body).toBe(result.calls[0].body);
  expect(result.attempts.attempts).toHaveLength(1);
});

for (const phase of ["auth", "pre-fetch", "fetch", "body"]) {
  test(`owner switch at ${phase} drops stale context without durable mutation`, async ({ page }) => {
    const result = await page.evaluate(async phase => {
      const attempt = await h.sent();
      const before = await h.snapshot();
      const switchOwner = async () => {
        await h.flow.prepareAccountSwitch();
        h.authEvent("authenticated", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
      };
      if (phase === "auth") h.authState.verifiedHook = switchOwner;
      if (phase === "pre-fetch") h.authState.sessionHook = switchOwner;
      const result = await h.dispatcher(async () => {
        if (phase === "fetch") await switchOwner();
        return { status: 200, json: async () => { if (phase === "body") await switchOwner(); return h.success(attempt); } };
      })(...h.args, attempt.attemptId);
      return { result, before, after: await h.snapshot(), calls: h.calls.length };
    }, phase);
    expect(result.calls).toBe(["auth", "pre-fetch"].includes(phase) ? 0 : 1);
    expect(result.result.status).toBe("not-ready");
    expect(result.after).toEqual(result.before);
  });
}

for (const boundary of ["logout-relogin", "token-refresh", "session-loss", "same-owner-new-binding"]) {
  test(`${boundary} prevents old response settlement even if owner returns`, async ({ page }) => {
    const result = await page.evaluate(async boundary => {
      const attempt = await h.sent();
      const before = await h.snapshot();
      const result = await h.dispatcher(async () => {
        if (boundary === "logout-relogin") { h.authEvent("signed-out"); h.authEvent("authenticated", h.owner.ownerId); }
        if (boundary === "token-refresh") { h.authEvent("authenticating"); h.authEvent("authenticated"); }
        if (boundary === "session-loss") h.authEvent("signed-out");
        if (boundary === "same-owner-new-binding") await h.raw("control", tx => {
          const store = tx.objectStore("control"); const get = store.get("workspace-binding");
          get.onsuccess = () => store.put({ ...get.result, bindingId: "new-binding" });
        });
        return h.response(h.success(attempt));
      })(...h.args, attempt.attemptId);
      const after = await h.snapshot();
      let newBindingRetry;
      if (boundary === "same-owner-new-binding") newBindingRetry = await h.dispatcher(() => { throw new Error("must not send"); })(
        h.owner.ownerId, "new-binding", h.article.id, attempt.attemptId);
      return { result, before, after, newBindingRetry, calls: h.calls.length };
    }, boundary);
    expect(result.result.status).toBe("not-ready");
    expect(result.calls).toBe(1);
    expect(result.after.records.progressCloudAttempts).toEqual(result.before.records.progressCloudAttempts);
    expect(result.after.records.progressRemoteObservations).toEqual(result.before.records.progressRemoteObservations);
    expect(result.after.records.progressDesired).toEqual(result.before.records.progressDesired);
    expect(result.after.article).toEqual(result.before.article);
  });
}

test("paired session token owner mismatch never reaches HTTP", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    const original = window.LingoFlowSupabaseAuth;
    window.LingoFlowSupabaseAuth = { ...original, getPublicClient: async () => ({ auth: { getSession: async () => ({
      data: { session: { user: { id: "different-owner" }, access_token: "mock-only" } }
    }) } }) };
    return { result: await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId), calls: h.calls };
  });
  expect(result.result.status).toBe("auth-paused");
  expect(result.calls).toEqual([]);
});

test("newer confirmed position survives success; localSeq continues on subsequent movement", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    let before;
    const result = await h.dispatcher(async () => {
      await h.movement(0.8);
      before = await h.repo.getProgressDesired(...h.args);
      return h.response(h.success(attempt));
    })(...h.args, attempt.attemptId);
    const after = await h.repo.getProgressDesired(...h.args);
    await h.movement(0.4);
    const next = await h.repo.getProgressDesired(...h.args);
    return { result, before, after, next };
  });
  expect(result.result.status).toBe("succeeded");
  expect(result.result.localCoverageAtSettlement).toBe("advanced");
  expect(result.after).toEqual(result.before);
  expect(result.next.record.localSeq).toBe(result.after.record.localSeq + 1);
  expect(result.next.record.confirmed.checkpoint.progress).toBe(0.4);
});

test("final read-only dispatch gate changing generation has no unguarded await to HTTP", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    const original = window.LingoFlowSyncStateRepository;
    let checks = 0;
    window.LingoFlowSyncStateRepository = { ...original, prepareProgressCloudDispatch: async (...args) => {
      const result = await original.prepareProgressCloudDispatch(...args);
      if (++checks === 2) h.authEvent("authenticated");
      return result;
    } };
    const before = await h.snapshot();
    const result = await h.dispatcher(() => { throw new Error("must not send"); })(...h.args, attempt.attemptId);
    return { result, checks, calls: h.calls, before, after: await h.snapshot() };
  });
  expect(result.checks).toBe(2);
  expect(result.calls).toEqual([]);
  expect(result.result.status).toBe("not-ready");
  expect(result.after).toEqual(result.before);
});

test("actual A→B binding replacement during HTTP keeps A unresolved and cannot touch B scope", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    const other = { ownerId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", bindingId: "binding-b" };
    let afterSwitch;
    const result = await h.dispatcher(async () => {
      await h.flow.prepareAccountSwitch();
      const replacement = await h.repo.replaceWorkspaceBinding({ from: h.owner, to: other, accountLabel: "mock@example.invalid" });
      if (replacement.status !== "replaced") throw new Error("fixture switch failed");
      h.authEvent("authenticated", other.ownerId);
      afterSwitch = await h.snapshot();
      return h.response(h.success(attempt));
    })(...h.args, attempt.attemptId);
    return { result, afterSwitch, after: await h.snapshot(),
      retry: await h.dispatcher(() => { throw new Error("must not send"); })(other.ownerId, other.bindingId, h.article.id, attempt.attemptId) };
  });
  expect(result.result.status).toBe("not-ready");
  expect(result.after).toEqual(result.afterSwitch);
  expect(result.after.records.progressCloudAttempts[0].status).toBe("may_have_sent");
  expect(result.after.records.progressCloudAttempts[0].bindingId).toBe("transport-binding");
  expect(result.retry.status).not.toBe("succeeded");
});

test("guard change in settlement's asynchronous Library precheck cannot start writes", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    const original = window.LingoFlowArticleLibrary;
    let changed = false;
    window.LingoFlowArticleLibrary = { ...original, getProgressContext: async (...args) => {
      const context = await original.getProgressContext(...args);
      if (!changed) { changed = true; h.authEvent("authenticated"); }
      return context;
    } };
    const before = await h.snapshot();
    const result = await h.dispatcher(() => h.response(h.success(attempt)))(...h.args, attempt.attemptId);
    return { result, changed, before, after: await h.snapshot() };
  });
  expect(result.changed).toBe(true);
  expect(result.result.status).toBe("not-ready");
  expect(result.after).toEqual(result.before);
});

for (const invalidation of ["generation", "last-write-generation", "deadline"]) {
  test(`settlement queued-write ${invalidation} change aborts entire transaction`, async ({ page }) => {
    const result = await page.evaluate(async invalidation => {
      const attempt = await h.sent();
      const before = await h.snapshot();
      const put = IDBObjectStore.prototype.put;
      let hit = false;
      IDBObjectStore.prototype.put = function(...args) {
        const request = put.apply(this, args);
        if (this.name === (invalidation === "last-write-generation" ? "progressCloudAttempts" : "progressRemoteObservations") && !hit) {
          hit = true;
          if (invalidation !== "deadline") h.authEvent("authenticated");
          else {
            const start = performance.now(); while (performance.now() - start < 200) { /* simulate queued write passing deadline */ }
          }
        }
        return request;
      };
      let result;
      try { result = await h.dispatcher(() => h.response(h.success(attempt)), invalidation === "deadline" ? 150 : 10000)(...h.args, attempt.attemptId); }
      finally { IDBObjectStore.prototype.put = put; }
      await new Promise(resolve => setTimeout(resolve, 30));
      return { result, hit, before, after: await h.snapshot() };
    }, invalidation);
    expect(result.hit).toBe(true);
    expect(result.result.status).toBe(invalidation === "deadline" ? "unknown" : "not-ready");
    expect(result.after).toEqual(result.before);
  });
}

for (const attention of [false, true]) {
  test(`two real tabs duplicate ${attention ? "recoverable attention" : "may_have_sent"}: same wire + idempotent settlement, no Web Locks`, async ({ page, context }) => {
    const setup = await page.evaluate(async attention => {
      const attempt = await h.sent();
      if (attention) await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId,
        { ...h.success(attempt), mutationId: crypto.randomUUID() });
      return { attempt, fixture: { owner: h.owner, articleId: h.article.id } };
    }, attention);
    const other = await context.newPage();
    await trapProgressNetwork(other); await other.goto("/"); await installHarness(other, setup.fixture);
    let arrivals = 0;
    const waiting = [];
    await context.exposeBinding("mockTransportBarrier", () => new Promise(resolve => {
      waiting.push(resolve);
      if (++arrivals === 2) for (const release of waiting) release();
    }));
    const run = target => target.evaluate(async attempt => {
      Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
      const result = await h.dispatcher(async () => {
        await window.mockTransportBarrier(); return h.response(h.success(attempt));
      })(...h.args, attempt.attemptId);
      return { result, calls: h.calls, attempts: await h.repo.listProgressCloudAttempts(...h.args) };
    }, setup.attempt);
    const results = await Promise.all([run(page), run(other)]);
    expect(results.map(item => item.calls.length)).toEqual([1, 1]);
    expect(results[0].calls[0].body).toBe(results[1].calls[0].body);
    expect(results.every(item => item.result.status === "succeeded")).toBe(true);
    expect(results.some(item => item.result.idempotent)).toBe(true);
    expect(results[1].attempts.attempts).toHaveLength(1);
    expect(other.__realProgress).toEqual([]);
    await other.close();
  });
}

test("repository settlement refuses a replaced durable cloudMutationId, not merely matching attemptId", async ({ page }) => {
  const result = await page.evaluate(async () => {
    const attempt = await h.sent();
    await h.alter(attempt, value => {
      value.cloudMutationId = crypto.randomUUID(); value.request.mutationId = value.cloudMutationId;
    });
    const before = await h.snapshot();
    const result = await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId,
      h.success(attempt), () => true, attempt.cloudMutationId);
    return { result, before, after: await h.snapshot() };
  });
  expect(result.result.status).toBe("not-ready");
  expect(result.after).toEqual(result.before);
});

test.describe("opt-in product Progress reads (mock HTTP only)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    if (!/^(Progress read:|Progress create:|Progress auto:|Progress restore:)/.test(testInfo.title)) return;
    const fixture = await page.evaluate(async () => {
      const owner = { ownerId: LingoFlowProgressReadApp.constants.TEST_OWNER, bindingId: "product-read-binding" };
      await LingoFlowSyncStateRepository.bindWorkspace(owner);
      const article = await LingoFlowArticleLibrary.createArticle({
        content: Array.from({ length: 24 }, (_, i) => `Paragraph ${i}. Reading stays local first with clear and useful sentences.`).join("\n\n")
      });
      return { owner, articleId: article.id };
    });
    await installHarness(page, fixture);
    await page.evaluate(async writeMode => {
      await h.repo.bindArticleRemoteRevision(...h.args, "revision:1", "a".repeat(64), "active", {
        articleRevision: "revision:1", readingEpoch: h.epoch, contentFingerprint: h.fp, lifecycle: "active"
      });
      const bootstrap = await h.repo.beginArticleBootstrap(h.owner.ownerId, h.owner.bindingId);
      await h.raw("control", tx => tx.objectStore("control").put({ ...bootstrap.state,
        status: "complete", phase: "complete", finalCursor: "cursor:0", pendingCursor: null,
        pendingHasMore: false, issueCount: 0 }));
      h.articleGeneration = 1;
      window.LingoFlowArticleSyncApp = {
        getState: () => ({ status: "active", syncStatus: "synced" }),
        getResolutionContext: () => ({ status: "ready", owner: { ...h.owner }, generation: h.articleGeneration }),
        isResolutionContextCurrent: c => c.generation === h.articleGeneration
      };
      h.readRow = overrides => ({ articleId: h.article.id, revision: "revision:10", cursor: "cursor:10",
        progress: 0.35, paragraphIndex: 4, parentReadingEpoch: h.epoch, contentFingerprint: h.fp,
        serverUpdatedAt: "2026-10-22T00:00:00Z", ...overrides });
      h.inventory = (rows = [h.readRow()], overrides = {}) => ({ status: "ready", rows,
        highWaterCursor: "cursor:10", nextArticleId: rows.at(-1)?.articleId || null, hasMore: false, ...overrides });
      h.pull = (changes = [], overrides = {}) => ({ status: "ready", changes,
        nextCursor: changes.at(-1)?.cursor || "cursor:10", hasMore: false, ...overrides });
      h.reply = (rpc, args) => h.response(rpc.endsWith("inventory") ? h.inventory() : h.pull([], { nextCursor: args.p_after_cursor }));
      h.readCalls = []; h.pushCalls = [];
      const original = window.fetch;
      window.fetch = (url, init) => {
        if (!String(url).includes("/rpc/lingoflow_progress_sync_")) return original(url, init);
        const rpc = String(url).split("/").at(-1), args = JSON.parse(init.body);
        if (rpc.endsWith("push")) {
          if (!h.pushReply) throw new Error("Progress write forbidden");
          h.pushCalls.push({ body: init.body, args });
          return Promise.resolve(h.pushReply(args));
        }
        if (!rpc.endsWith("inventory") && !rpc.endsWith("pull")) throw new Error("Progress write forbidden");
        h.readCalls.push({ rpc, args });
        return Promise.resolve(h.reply(rpc, args, init));
      };
      h.enable = () => localStorage.setItem(LingoFlowProgressReadApp.constants.DEV_FLAG, "1");
      h.read = () => LingoFlowProgressReadApp.readNow();
      h.observation = async () => (await h.repo.getProgressRemoteObservation(...h.args)).observation;
      h.activate = () => window.dispatchEvent(new CustomEvent("lingoflow:article-sync-status", {
        detail: { status: "active", syncStatus: "synced" }
      }));
      if (writeMode) {
        localStorage.setItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY, h.article.id);
        h.serverWrites = 0; h.serverProgress = null; h.receipts = new Map();
        h.reply = (rpc, args) => h.response(rpc.endsWith("inventory")
          ? h.inventory(h.serverProgress ? [h.serverProgress] : [], { highWaterCursor: h.serverProgress?.cursor || "cursor:10" })
          : h.pull([], { nextCursor: args.p_after_cursor }));
        h.serverPush = args => {
          const request = args.p_mutation, old = h.receipts.get(request.mutationId);
          if (writeMode === "create" && (request.expectedState !== "absent" || request.expectedProgressRevision !== null)) throw new Error("CREATE-only mock");
          if (old) {
            if (old.body !== JSON.stringify(args)) throw new Error("mutation ID reused");
            return old.result;
          }
          if (request.expectedState === "absent" ? Boolean(h.serverProgress)
            : !h.serverProgress || request.expectedProgressRevision !== h.serverProgress.revision) return { status: "conflict", reason: "revision-mismatch",
            articleId: h.article.id, mutationId: request.mutationId,
            currentRevision: h.serverProgress?.revision || null, currentCursor: h.serverProgress?.cursor || null };
          const result = { status: "applied", mutationId: request.mutationId, articleId: request.articleId,
            revision: `revision:${h.serverProgress ? BigInt(h.serverProgress.revision.slice(9)) + 1n : 1n}`,
            cursor: `cursor:${BigInt(h.serverProgress?.cursor.slice(7) || "10") + 1n}`, parentReadingEpoch: request.parentReadingEpoch,
            contentFingerprint: request.contentFingerprint, progress: request.progress,
            paragraphIndex: request.paragraphIndex, serverUpdatedAt: "2026-10-22T00:00:00Z" };
          const { status, mutationId, ...row } = result;
          h.serverProgress = row; h.serverWrites++;
          h.receipts.set(request.mutationId, { body: JSON.stringify(args), result });
          return result;
        };
        h.pushReply = args => h.response(h.serverPush(args));
        h.enableWrite = () => localStorage.setItem(LingoFlowProgressCreateApp.constants.WRITE_FLAG, "1");
        h.createFirst = () => LingoFlowProgressCreateApp.createFirstProgress(h.article.id);
        h.attempts = async () => (await h.repo.listProgressCloudAttempts(...h.args)).attempts;
        h.enableAuto = () => localStorage.setItem(LingoFlowProgressCreateApp.constants.AUTO_FLAG, "1");
        h.startAuto = (options = {}) => {
          LingoFlowProgressUploadApp.dispose();
          h.auto = LingoFlowProgressUploadApp.create({ debounceMs: 20, ...options });
          h.auto.install();
        };
        h.seedObservation = async () => {
          h.enable();
          h.serverProgress = h.readRow({ revision: "revision:1", progress: 0.2, paragraphIndex: 4 });
          await h.read();
          localStorage.setItem(LingoFlowProgressRestoreApp.constants.RESTORE_FLAG, "1");
        };
        h.restore = (reader = { isCurrent: () => true }) => LingoFlowProgressRestoreApp.restoreForOpen(h.article.id, reader);
      }
    }, testInfo.title.startsWith("Progress create:") ? "create" : /^(Progress auto:|Progress restore:)/.test(testInfo.title) ? "auto" : null);
  });

  test("Progress auto: trial settings are local-owner-only and never enable flags or send", async ({ page }) => {
    const before = await page.evaluate(async () => ({ snapshot: await h.snapshot(), reads: h.readCalls.length }));
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialSection")).toBeVisible();
    await expect(page.locator("#progressTrialStart")).toBeEnabled();
    await expect(page.locator("#progressTrialArticleId")).toHaveText(await page.evaluate(() => h.article.id));
    await page.click("#progressTrialRefresh");
    const after = await page.evaluate(async () => ({ snapshot: await h.snapshot(), reads: h.readCalls.length,
      pushes: h.pushCalls, flags: ["read", "create", "upload", "restore"].map(name =>
        localStorage.getItem(`lingoflow_progress_${name}_dev`)) }));
    expect(after.snapshot).toEqual(before.snapshot); expect(after.reads).toBe(before.reads);
    expect(after.pushes).toEqual([]); expect(after.flags).toEqual([null, null, null, null]);
    await page.evaluate(async () => {
      h.authState.ownerId = "another-owner";
      await LingoFlowProgressTrialUI.refresh();
    });
    await expect(page.locator("#progressTrialSection")).toBeHidden();
    await expect(page.locator("#progressTrialArticleId")).toHaveText("");
  });

  async function openStatusCheck(page, setup = null) {
    await page.evaluate(async () => {
      await h.lib.getProgressContext(h.article.id, h.owner);
      h.statusFacts = async () => ({ data: await h.snapshot(), progress: await h.lib.snapshotProgressState(),
        storage: { ...localStorage }, readState: LingoFlowProgressReadApp.getState() });
    });
    if (setup) await page.evaluate(setup);
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"stage":"complete"');
    await page.evaluate(() => {
      h.checkWrites = [];
      for (const name of ["put", "add", "delete", "clear"]) {
        const original = IDBObjectStore.prototype[name];
        IDBObjectStore.prototype[name] = function(...args) { h.checkWrites.push(this.name); return original.apply(this, args); };
      }
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) { h.checkWrites.push("storage"); return set.call(this, key, value); };
    });
    return page.evaluate(() => h.statusFacts());
  }

  async function openReaderDiagnostics(page, setup = null) {
    const facts = await openStatusCheck(page, setup);
    await page.getByText("本地阅读验收诊断（仅读）", { exact: true }).click();
    await expect(page.locator("#progressReaderVersion")).toContainText("reader-passive-input-v1");
    return facts;
  }

  async function openSecondDiagnosticArticle(page) {
    await openReaderDiagnostics(page, async () => {
      const article = await h.lib.createArticle({ title: "Second diagnostic article", content: "An independent reading position." });
      const fingerprint = await h.resume.fingerprintContent(article.content);
      h.second = [h.owner.ownerId, h.owner.bindingId, article.id];
      await h.repo.bindArticleRemoteRevision(...h.second, "revision:1", "b".repeat(64), "active", {
        articleRevision: "revision:1", readingEpoch: h.epoch, contentFingerprint: fingerprint, lifecycle: "active"
      });
      await h.lib.getProgressContext(article.id, h.owner);
      h.serverProgress = h.readRow({ progress: 0.35, paragraphIndex: 4 });
    });
    return page.evaluate(() => [h.article.id, h.second[2]]);
  }

  test("Progress auto: diagnostic selection reads only the chosen Article without changing the write allowlist", async ({ page }) => {
    const [first, second] = await openSecondDiagnosticArticle(page);
    const result = page.locator("#progressReaderResult"), comparison = page.locator("#progressReaderAfter");
    await page.click("#progressReaderBefore");
    await expect(result).toContainText(first);
    await page.click("#progressTrialCheck");
    await expect(page.locator("#progressTrialCheckCloud")).toContainText("35% · 第 5 段 · 版本 10");
    await page.selectOption("#progressTrialArticleSelect", second);
    await expect(result).toContainText("旧基线已失效");
    await expect(comparison).toBeDisabled();
    await expect(page.locator("#progressTrialCheckCloud")).not.toContainText("35%");
    await page.click("#progressReaderBefore");
    await expect(result).toContainText(second);
    await page.click("#progressTrialCheck");
    await expect(page.locator("#progressTrialCheckArticle")).toContainText(second);
    await expect(page.locator("#progressTrialCheckCloud")).toContainText("明确没有记录");
    expect(await page.evaluate(() => ({ allowlist: localStorage.getItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY),
      admitsChoice: LingoFlowProgressSyncCloudService.isArticleWriteAllowed(h.second[2]),
      flags: ["read", "create", "upload", "restore"].map(name => localStorage.getItem(`lingoflow_progress_${name}_dev`)),
      writes: h.checkWrites, pushes: h.pushCalls })))
      .toEqual({ allowlist: first, admitsChoice: false, flags: [null, null, null, null], writes: [], pushes: [] });
  });

  test("Progress auto: diagnostic selection rejects results that arrive after switching articles", async ({ page }) => {
    const [first, second] = await openSecondDiagnosticArticle(page);
    await page.evaluate(() => {
      const databases = indexedDB.databases.bind(indexedDB);
      indexedDB.databases = () => new Promise(resolve => {
        h.releaseLocalSample = () => { indexedDB.databases = databases; resolve(databases()); };
      });
    });
    await page.click("#progressReaderBefore");
    await expect.poll(() => page.evaluate(() => typeof h.releaseLocalSample)).toBe("function");
    await page.selectOption("#progressTrialArticleSelect", second);
    await page.evaluate(() => h.releaseLocalSample());
    await expect(page.locator("#progressReaderAfter")).toBeDisabled();
    await expect(page.locator("#progressReaderResult")).not.toContainText(first);
    await expect(page.locator("#progressReaderBefore")).toBeEnabled();

    await page.selectOption("#progressTrialArticleSelect", first);
    await page.evaluate(() => {
      const reply = h.reply;
      h.reply = (...args) => new Promise(resolve => {
        h.releaseOldInventory = () => { h.reply = reply; resolve(reply(...args)); };
      });
    });
    await page.click("#progressTrialCheck");
    await expect.poll(() => page.evaluate(() => typeof h.releaseOldInventory)).toBe("function");
    await page.selectOption("#progressTrialArticleSelect", second);
    await expect(page.locator("#progressTrialCheckReason")).toContainText("已切换诊断文章");
    await page.evaluate(() => h.releaseOldInventory());
    await page.click("#progressTrialCheck");
    await expect(page.locator("#progressTrialCheckArticle")).toContainText(second);
    await expect(page.locator("#progressTrialCheckCloud")).toContainText("明确没有记录");
    expect(await page.evaluate(() => ({ writes: h.checkWrites, pushes: h.pushCalls }))).toEqual({ writes: [], pushes: [] });
  });

  test("Progress auto: reader diagnostics compare absent records without writes or HTTP", async ({ page }) => {
    const before = await openReaderDiagnostics(page);
    await page.click("#progressReaderBefore");
    await expect(page.locator("#progressReaderResult")).toContainText("已记录测试前基线");
    await expect(page.locator("#progressReaderResult")).toContainText("Resume：不存在");
    await page.click("#progressReaderAfter");
    await expect(page.locator("#progressReaderResult")).toContainText("已比较测试后状态");
    const result = await page.evaluate(() => LingoFlowProgressDiagnostics.getView());
    expect(result.items.map(item => item.comparison)).toEqual(Array(5).fill("unchanged"));
    expect(await page.evaluate(() => h.statusFacts())).toEqual(before);
    expect(await page.evaluate(() => ({ writes: h.checkWrites, reads: h.readCalls, pushes: h.pushCalls })))
      .toEqual({ writes: [], reads: [], pushes: [] });
  });

  for (const failure of ["read failure", "missing database", "wrong database version", "aborted transaction", "old document"]) {
    test(`Progress auto: reader diagnostics ${failure} is UNKNOWN and never initializes storage`, async ({ page }) => {
      const before = await openReaderDiagnostics(page);
      const result = await page.evaluate(async failure => {
        const original = IDBDatabase.prototype.transaction, databases = indexedDB.databases, runtime = LingoFlowReaderRuntime;
        if (failure === "read failure") IDBDatabase.prototype.transaction = function() { throw new Error("sensitive-error-must-not-appear"); };
        if (failure === "missing database") indexedDB.databases = async () => [];
        if (failure === "wrong database version") indexedDB.databases = async () => (await databases.call(indexedDB)).map(db => ({ ...db, version: db.version + 1 }));
        if (failure === "aborted transaction") IDBDatabase.prototype.transaction = function(...args) {
          const tx = original.apply(this, args); queueMicrotask(() => { try { tx.abort(); } catch {} }); return tx;
        };
        if (failure === "old document") window.LingoFlowReaderRuntime = undefined;
        try { return await LingoFlowProgressDiagnostics.recordBefore(h.article.id); }
        finally { IDBDatabase.prototype.transaction = original; indexedDB.databases = databases; window.LingoFlowReaderRuntime = runtime; }
      }, failure);
      expect(result.status).toBe("unknown");
      expect(result.hasBaseline).toBe(false);
      expect(result.items.every(item => item.comparison === "unknown")).toBe(true);
      expect(JSON.stringify(result)).not.toContain("sensitive-error");
      expect(await page.evaluate(() => h.statusFacts())).toEqual(before);
      expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
    });
  }

  test("Progress auto: reader diagnostics distinguish a missing runtime marker from a missing diagnostics script", async ({ page }) => {
    await openReaderDiagnostics(page);
    await page.evaluate(async () => {
      window.LingoFlowReaderRuntime = undefined;
      await LingoFlowProgressTrialUI.refresh();
    });
    await expect(page.locator("#progressReaderVersion")).toContainText("本地阅读诊断已加载，当前页面的 Reader 保护仍无法确认");
    await expect(page.locator("#progressReaderBefore")).toBeDisabled();
    await page.evaluate(async () => {
      window.LingoFlowProgressDiagnostics = undefined;
      await LingoFlowProgressTrialUI.refresh();
    });
    await expect(page.locator("#progressReaderVersion")).toContainText("本地阅读诊断尚未就绪");
    await expect(page.locator("#progressReaderBefore")).toBeDisabled();
    await expect(page.locator("#progressReaderAfter")).toBeDisabled();
  });

  test("Progress auto: reader diagnostics classify time metadata separately from positions", async ({ page }) => {
    await openReaderDiagnostics(page, async () => h.lib.updateArticleReading(h.article.id, { updatedAt: "2026-10-01T00:00:00Z" }));
    await page.click("#progressReaderBefore");
    await expect(page.locator("#progressReaderResult")).toContainText("已记录测试前基线");
    await page.evaluate(async () => { await h.lib.updateArticleReading(h.article.id, { updatedAt: "2026-10-02T00:00:00Z" }); h.checkWrites = []; });
    await page.click("#progressReaderAfter");
    await expect(page.locator("#progressReaderResult")).toContainText("Furthest：仅时间元数据变化");
    expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
  });

  for (const change of ["account", "article", "document", "generation"]) {
    test(`Progress auto: reader diagnostics invalidate baseline after ${change}`, async ({ page }) => {
      await openReaderDiagnostics(page);
      await page.click("#progressReaderBefore");
      await expect(page.locator("#progressReaderResult")).toContainText("已记录测试前基线");
      if (change === "document") {
        await page.reload();
        expect(await page.evaluate(() => LingoFlowProgressDiagnostics.getView().hasBaseline)).toBe(false);
      } else if (change === "article") {
        await page.locator("#progressTrialArticleSelect").selectOption(await page.evaluate(() => h.article.id));
        await page.click("#progressTrialChoose"); // Explicit selection invalidates even the same ID.
        expect(await page.evaluate(() => LingoFlowProgressDiagnostics.getView().hasBaseline)).toBe(false);
      } else {
        await page.evaluate(change => {
          if (change === "account") { h.authEvent("authenticated", "another-owner"); h.authEvent(); }
          else h.articleGeneration++;
        }, change);
        expect(await page.evaluate(() => LingoFlowProgressDiagnostics.getView().hasBaseline)).toBe(false);
      }
    });
  }

  test("Progress auto: reader diagnostics baseline survives passive UI navigation and sees real reading changes", async ({ page }) => {
    await openReaderDiagnostics(page, async () => h.repo.recordProgressRemoteObservation(...h.args, {
      kind: "revision", revision: "revision:10", cursor: "cursor:10", parentReadingEpoch: h.epoch,
      contentFingerprint: h.fp, checkpoint: { progress: 0.2, paragraphIndex: 2 }
    }));
    expect(await page.evaluate(() => Boolean(readingProgressSession))).toBe(false);
    await page.click("#progressReaderBefore");
    await expect(page.locator("#progressReaderResult")).toContainText("已记录测试前基线");
    const id = await page.evaluate(() => h.article.id);
    await page.getByRole("button", { name: "关闭设置", exact: true }).click();
    await page.click("#myArticlesInputButton");
    await page.locator(`.myArticleItem[data-article-id="${id}"]`).getByRole("button", { name: /打开文章/ }).click();
    await page.waitForTimeout(900);
    const passive = await page.evaluate(() => LingoFlowProgressDiagnostics.compareAfter(h.article.id));
    expect(passive.items.map(item => item.comparison)).toEqual(Array(5).fill("unchanged"));
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(async () => (await h.repo.getProgressDesired(...h.args)).record?.confirmed != null)).toBe(true);
    await page.getByRole("button", { name: "返回上一页", exact: true }).click();
    await page.getByRole("button", { name: "关闭我的文章", exact: true }).click();
    await page.click("#homeSettingsButton");
    await page.evaluate(() => { h.checkWrites = []; });
    await page.click("#progressReaderAfter");
    await expect(page.locator("#progressReaderResult")).toContainText("已比较测试后状态");
    const result = await page.evaluate(() => LingoFlowProgressDiagnostics.getView());
    expect(result.items.map(item => item.comparison)).toEqual(["changed", "changed", "changed", "changed", "unchanged"]);
    expect(await page.evaluate(() => ({ writes: h.checkWrites, pushes: h.pushCalls }))).toEqual({ writes: [], pushes: [] });
  });

  test("Progress auto: reader diagnostics use only readonly transactions and never call initializing APIs", async ({ page }) => {
    await openReaderDiagnostics(page);
    const result = await page.evaluate(async () => {
      const transaction = IDBDatabase.prototype.transaction;
      const modes = [];
      IDBDatabase.prototype.transaction = function(stores, mode, ...rest) { modes.push(mode); return transaction.call(this, stores, mode, ...rest); };
      const forbidden = () => { throw new Error("diagnostic called an initializer"); };
      window.LingoFlowArticleLibrary = { ...h.lib, getProgressContext: forbidden, openDatabase: forbidden };
      window.LingoFlowSyncStateRepository = { ...h.repo, openDatabase: forbidden };
      try { return { state: await LingoFlowProgressDiagnostics.recordBefore(h.article.id), modes }; }
      finally {
        IDBDatabase.prototype.transaction = transaction;
        window.LingoFlowArticleLibrary = h.lib; window.LingoFlowSyncStateRepository = h.repo;
      }
    });
    expect(result.state.status).toBe("recorded");
    expect(result.modes.length).toBeGreaterThan(0);
    expect(result.modes.every(mode => mode === "readonly")).toBe(true);
    expect(JSON.stringify(result.state)).not.toContain("Reading stays local first");
    expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
  });

  for (const change of ["generation", "reader state", "account"]) {
    test(`Progress auto: reader diagnostics reject ${change} changing during a delayed read`, async ({ page }) => {
      await openReaderDiagnostics(page);
      const result = await page.evaluate(async change => {
        const databases = indexedDB.databases, reader = LingoFlowProgressReaderState;
        let release;
        indexedDB.databases = async () => { await new Promise(resolve => { release = resolve; }); return databases.call(indexedDB); };
        const pending = LingoFlowProgressDiagnostics.recordBefore(h.article.id);
        indexedDB.databases = databases;
        if (change === "generation") h.articleGeneration++;
        if (change === "account") h.authState.ownerId = "another-owner";
        if (change === "reader state") window.LingoFlowProgressReaderState = { capture: () => ({ status: "blocked" }) };
        // The captured Reader token observes its actual generation; simulate
        // a queued movement without writing any reading state in this test.
        if (change === "reader state") readerMovementGeneration++;
        release();
        try { return await pending; } finally { window.LingoFlowProgressReaderState = reader; }
      }, change);
      expect(result.status).toBe("unknown");
      expect(result.hasBaseline).toBe(false);
      expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    });
  }

  test("Progress auto: reader diagnostics report existing desired and UNKNOWN attempt without resolving them", async ({ page }) => {
    await openReaderDiagnostics(page, async () => {
      await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: "revision:10", cursor: "cursor:10",
        parentReadingEpoch: h.epoch, contentFingerprint: h.fp, checkpoint: { progress: 0.2, paragraphIndex: 2 } });
      await h.sent();
    });
    const before = await page.evaluate(() => h.statusFacts());
    await page.click("#progressReaderBefore");
    await expect(page.locator("#progressReaderResult")).toContainText("may_have_sent");
    await page.click("#progressReaderAfter");
    await expect(page.locator("#progressReaderResult")).toContainText("Attempt：未变化");
    expect(await page.evaluate(() => h.statusFacts())).toEqual(before);
    expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
  });

  for (const kind of ["cloud-only", "absent", "matching settled", "matching retained"]) {
    test(`Progress auto: trial status check ${kind} is fresh and strictly read-only with all flags OFF`, async ({ page }) => {
      await page.evaluate(async kind => {
        if (kind.startsWith("matching")) {
          await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: "revision:10", cursor: "cursor:10",
            parentReadingEpoch: h.epoch, contentFingerprint: h.fp, checkpoint: { progress: 0.2, paragraphIndex: 2 } });
          const attempt = await h.sent(0.3, 3);
          const desired = (await h.repo.getProgressDesired(...h.args)).record;
          await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId, h.success(attempt));
          if (kind === "matching retained") await h.raw("progressDesired", tx => tx.objectStore("progressDesired").put(desired));
          h.serverProgress = h.readRow({ revision: "revision:11", cursor: "cursor:11", progress: 0.3, paragraphIndex: 3 });
        } else h.serverProgress = kind === "absent" ? null : h.readRow({ revision: "revision:5", progress: 0.284313, paragraphIndex: 6 });
      }, kind);
      const before = await openStatusCheck(page);
      await page.click("#progressTrialCheck");
      await expect(page.locator("#progressTrialCheckSummary")).toHaveText(kind === "cloud-only" ? "云端已有位置，本机尚无恢复位置"
        : kind === "absent" ? "本次查询确认云端暂无进度" : "本地与本次云端位置一致");
      await expect(page.locator("#progressTrialCheckCloud")).toContainText(kind === "cloud-only" ? "28.43% · 第 7 段 · 版本 5"
        : kind === "absent" ? "明确没有记录" : "30% · 第 4 段 · 版本 11");
      if (kind === "matching retained") await expect(page.locator("#progressTrialCheckActions")).toContainText("已验证结算，不会重发");
      expect(await page.evaluate(() => h.statusFacts())).toEqual(before);
      expect(await page.evaluate(() => ({ writes: h.checkWrites, pushes: h.pushCalls, calls: h.readCalls.length })))
        .toEqual({ writes: [], pushes: [], calls: 2 });
      await expect(page.locator("#progressTrialCheckTime")).not.toContainText("尚未完成");
      await expect(page.locator("#progressTrialStart")).toBeEnabled();
      if (kind === "cloud-only") {
        await page.click("#progressTrialRefresh");
        await expect(page.locator("#progressTrialCheckCloud")).toContainText("历史查询，不代表当前");
        expect(await page.evaluate(() => h.readCalls.length)).toBe(2);
      }
    });
  }

  for (const failure of ["http", "malformed", "partial", "contradictory absence"]) {
    test(`Progress auto: trial status check ${failure} never uses cached progress or manufactures absence`, async ({ page }) => {
      const before = await openStatusCheck(page, async () => {
        await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: "revision:5", cursor: "cursor:10",
          parentReadingEpoch: h.epoch, contentFingerprint: h.fp, checkpoint: { progress: 0.284313, paragraphIndex: 6 } });
      });
      await page.evaluate(failure => {
        let count = 0;
        h.reply = () => {
          count++;
          if (failure === "contradictory absence") return h.response(count === 1 ? h.inventory([]) : h.pull());
          if (failure === "malformed") return h.response({ status: "ready", rows: [] });
          if (failure === "partial" && count === 1) return h.response(h.inventory([h.readRow()], { hasMore: true }));
          return h.response({}, 503);
        };
      }, failure);
      await page.click("#progressTrialCheck");
      await expect(page.locator("#progressTrialCheckSummary")).toHaveText("无法确认同步状态，请保持暂停");
      await expect(page.locator("#progressTrialCheckCloud")).toContainText("无法确认；不使用历史缓存代替");
      await expect(page.locator("#progressTrialCheckCloud")).not.toContainText("28.43%");
      expect(await page.evaluate(() => h.statusFacts())).toEqual(before);
      expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
      expect(await page.evaluate(() => h.readCalls.length)).toBe(["partial", "contradictory absence"].includes(failure) ? 2 : 1);
    });
  }

  for (const kind of ["desired", "UNKNOWN", "conflict", "reader busy"]) {
    test(`Progress auto: trial status check exposes ${kind} without resolving or clearing it`, async ({ page }) => {
      const before = await openStatusCheck(page);
      await page.evaluate(async kind => {
        h.serverProgress = h.readRow({ progress: 0.2, paragraphIndex: 2 });
        if (kind === "desired") await h.movement(0.35);
        if (kind === "UNKNOWN") {
          await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: "revision:10", cursor: "cursor:10",
            parentReadingEpoch: h.epoch, contentFingerprint: h.fp, checkpoint: { progress: 0.2, paragraphIndex: 2 } });
          await h.sent(0.4);
        }
        if (kind === "conflict") await h.repo.captureArticleRuntimeIssue({ ...h.owner, articleId: h.article.id,
          reason: "revision-conflict", remoteCursor: "cursor:1", remoteRevision: "revision:1", localProjection: null, remoteProjection: null });
        if (kind === "reader busy") window.LingoFlowProgressReaderState = { capture: () => ({ status: "blocked", isCurrent: () => false }) };
        h.checkWrites = [];
      }, kind);
      const expected = await page.evaluate(() => h.statusFacts());
      await page.click("#progressTrialCheck");
      await expect(page.locator("#progressTrialCheckSummary")).not.toContainText("正在只读检查");
      if (kind === "reader busy") {
        await expect(page.locator("#progressTrialCheckActions")).toHaveText("未完成上传动作：无法确认");
        await expect(page.locator("#progressTrialCheckReason")).toContainText("尚未保存的位置");
      } else await expect(page.locator("#progressTrialCheckActions")).toContainText(kind === "desired" ? "尚未上传的本地阅读位置"
        : kind === "UNKNOWN" ? "上传结果未知" : "同步冲突");
      expect(await page.evaluate(() => h.statusFacts())).toEqual(expected);
      expect(await page.evaluate(() => h.checkWrites)).toEqual([]);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
      expect(before.storage.lingoflow_progress_upload_dev).toBeUndefined();
    });
  }

  test("Progress auto: trial status check survives ordinary Article Sync notifications", async ({ page }) => {
    const before = await openStatusCheck(page, () => { h.serverProgress = h.readRow({ progress: 0.284313, paragraphIndex: 6 }); });
    await page.evaluate(() => {
      const reply = h.reply, base = LingoFlowArticleSyncApp;
      let delayed = false, syncStatus = "synced";
      window.LingoFlowArticleSyncApp = { ...base, getState: () => ({ status: "active", syncStatus }) };
      h.pollNotice = status => {
        syncStatus = status;
        window.dispatchEvent(new CustomEvent("lingoflow:article-sync-status", { detail: { status: "active", syncStatus } }));
      };
      h.reply = (...args) => {
        if (delayed) return reply(...args);
        delayed = true;
        return new Promise(resolve => { window.releaseStatusCheck = () => resolve(reply(...args)); });
      };
    });
    await page.click("#progressTrialCheck");
    await expect.poll(() => page.evaluate(() => typeof window.releaseStatusCheck)).toBe("function");
    await page.evaluate(() => { h.pollNotice("syncing"); h.pollNotice("synced"); h.pollNotice("synced"); });
    await expect(page.locator("#progressTrialCheckSummary")).toContainText("正在只读检查");
    await expect(page.locator("#progressTrialStart")).toBeDisabled();
    await page.evaluate(() => releaseStatusCheck());
    await expect(page.locator("#progressTrialCheckCloud")).toHaveText("云端进度（本次查询）：28.43% · 第 7 段 · 版本 10");
    await page.evaluate(() => h.pollNotice("synced"));
    await expect(page.locator("#progressTrialCheckCloud")).toContainText("历史查询，不代表当前）：28.43% · 第 7 段 · 版本 10");
    await expect(page.locator("#progressTrialStart")).toBeEnabled();
    expect(await page.evaluate(() => h.statusFacts())).toEqual(before);
    expect(await page.evaluate(() => ({ writes: h.checkWrites, pushes: h.pushCalls, calls: h.readCalls.length })))
      .toEqual({ writes: [], pushes: [], calls: 2 });
  });

  for (const change of ["same owner reauth", "auth unavailable", "account", "binding", "generation", "Article generation notification",
    "Article paused notification", "Parent changed during poll", "local reading changed during poll", "unflushed movement"]) {
    test(`Progress auto: trial status check discards delayed results after ${change}`, async ({ page }) => {
      await openStatusCheck(page, () => { h.serverProgress = h.readRow({ progress: 0.284313, paragraphIndex: 6 }); });
      await page.evaluate(() => {
        window.statusReaderCurrent = true;
        window.LingoFlowProgressReaderState = { capture: () => ({ status: "ready", isCurrent: () => statusReaderCurrent }) };
        const reply = h.reply;
        let delayed = false;
        h.reply = (...args) => {
          if (delayed) return reply(...args);
          delayed = true;
          return new Promise(resolve => { window.releaseStatusCheck = () => resolve(reply(...args)); });
        };
      });
      await page.click("#progressTrialCheck");
      await expect.poll(() => page.evaluate(() => typeof releaseStatusCheck)).toBe("function");
      const expected = await page.evaluate(async change => {
        if (change === "same owner reauth") h.authEvent();
        if (change === "auth unavailable") h.authEvent("paused");
        if (change === "account") h.authEvent("authenticated", "another-owner");
        if (change === "binding") await h.raw("control", tx => tx.objectStore("control").put({ key: "workspace-binding", ...h.owner, bindingId: "changed" }));
        if (change === "generation") h.articleGeneration++;
        if (change === "Article generation notification") { h.articleGeneration++; h.activate(); }
        if (change === "Article paused notification") {
          const base = LingoFlowArticleSyncApp;
          window.LingoFlowArticleSyncApp = { ...base, getState: () => ({ status: "paused" }) };
          window.dispatchEvent(new CustomEvent("lingoflow:article-sync-status", { detail: { status: "paused" } }));
        }
        if (change === "Parent changed during poll") {
          await h.repo.bindArticleRemoteRevision(...h.args, "revision:2", "b".repeat(64), "active", {
            articleRevision: "revision:2", readingEpoch: "22222222-2222-4222-8222-222222222222", contentFingerprint: h.fp, lifecycle: "active"
          });
          h.activate();
        }
        if (change === "local reading changed during poll") {
          await h.lib.updateArticleReading(h.article.id, {
            resume: h.resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, h.fp)
          });
          h.activate();
        }
        if (change === "unflushed movement") statusReaderCurrent = false;
        h.checkWrites = [];
        releaseStatusCheck();
        return h.statusFacts();
      }, change);
      await expect(page.locator("#progressTrialCheckCloud")).not.toContainText("28.43%");
      if (!["account", "auth unavailable"].includes(change)) await expect(page.locator("#progressTrialCheckSummary")).toHaveText("无法确认同步状态，请保持暂停");
      else await expect(page.locator("#progressTrialSection")).toBeHidden();
      expect(await page.evaluate(() => h.statusFacts())).toEqual(expected);
      expect(await page.evaluate(() => h.checkWrites)).toEqual([]); expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    });
  }

  test("Progress auto: trial status check rejects scope loss during local hashing before HTTP", async ({ page }) => {
    const before = await openStatusCheck(page);
    const result = await page.evaluate(async () => {
      const resume = LingoFlowReadingResume;
      window.LingoFlowReadingResume = { ...resume, fingerprintContent: async content => {
        const fingerprint = await resume.fingerprintContent(content);
        h.authEvent("authenticated", "another-owner");
        return fingerprint;
      } };
      const checked = await LingoFlowProgressReadApp.inspectForTrial(h.article.id);
      return { checked, after: await h.statusFacts(), reads: h.readCalls, pushes: h.pushCalls, writes: h.checkWrites };
    });
    expect(result.checked.reason).toBe("scope-changed"); expect(result.checked.local).toBeUndefined();
    expect(result.after).toEqual(before); expect(result.reads).toEqual([]); expect(result.pushes).toEqual([]); expect(result.writes).toEqual([]);
  });

  test("Progress auto: trial status check coalesces clicks, cannot start, and pause cancels without Push", async ({ page }) => {
    await openStatusCheck(page);
    await page.evaluate(() => {
      const reply = h.reply;
      h.reply = (...args) => new Promise(resolve => { window.releaseStatusCheck = () => resolve(reply(...args)); });
      document.getElementById("progressTrialCheck").click();
      document.getElementById("progressTrialCheck").click();
      document.getElementById("progressTrialStart").click();
    });
    await expect.poll(() => page.evaluate(() => h.readCalls.length)).toBe(1);
    await expect(page.locator("#progressTrialStart")).toBeDisabled();
    await page.click("#progressTrialPause");
    await page.evaluate(() => releaseStatusCheck());
    await expect(page.locator("#progressTrialFeedback")).toContainText("四项实验功能已关闭");
    expect(await page.evaluate(() => ["read", "create", "upload", "restore"].map(name => localStorage.getItem(`lingoflow_progress_${name}_dev`))))
      .toEqual(["0", "0", "0", "0"]);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  for (const state of ["managed marker", "flags ON"]) {
    test(`Progress auto: trial status check cannot alter ${state} or its write permission`, async ({ page }) => {
      await openStatusCheck(page);
      const result = await page.evaluate(async state => {
        if (state === "managed marker") localStorage.setItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY, "preserve-marker");
        else for (const name of ["read", "create", "upload", "restore"]) localStorage.setItem(`lingoflow_progress_${name}_dev`, "1");
        const before = await h.statusFacts(); h.checkWrites = [];
        const checked = await LingoFlowProgressReadApp.inspectForTrial(h.article.id);
        return { before, after: await h.statusFacts(), checked, writes: h.checkWrites, pushes: h.pushCalls, reads: h.readCalls };
      }, state);
      expect(result.checked.status).toBe("unknown"); expect(result.checked.reason).toBe("check-not-available");
      expect(result.after).toEqual(result.before); expect(result.writes).toEqual([]);
      expect(result.pushes).toEqual([]); expect(result.reads).toEqual([]);
    });
  }

  test("Progress auto: workspace initialization makes a fresh Article selectable with only metadata added", async ({ page }) => {
    const before = await page.evaluate(async () => {
      localStorage.removeItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY);
      return { data: await h.snapshot(), progress: await h.lib.snapshotProgressState(), storage: { ...localStorage },
        context: (await h.lib.getProgressContext(h.article.id, h.owner, { initialize: false })).status };
    });
    expect(before.context).toBe("scope-missing"); expect(before.progress.scope).toBeNull();
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"workspaceInitialization":"created"');
    const after = await page.evaluate(async () => ({ data: await h.snapshot(), progress: await h.lib.snapshotProgressState(),
      storage: { ...localStorage }, context: (await h.lib.getProgressContext(h.article.id, h.owner, { initialize: false })).status,
      chosen: [...document.getElementById("progressTrialArticleSelect").options].some(option => option.value === h.article.id),
      pushes: h.pushCalls, reads: h.readCalls }));
    expect(after.data).toEqual(before.data); expect(after.storage).toEqual(before.storage);
    expect(after.progress.fences).toEqual(before.progress.fences);
    expect(after.progress.scope).toMatchObject({ key: "workspace", ownerId: await page.evaluate(() => h.owner.ownerId),
      bindingId: "product-read-binding" });
    expect(after.context).toBe("ready"); expect(after.chosen).toBe(true);
    expect(after.pushes).toEqual([]); expect(after.reads).toEqual([]);
  });

  test("Progress auto: workspace initialization is idempotent and preserves existing real movement", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.movement(0.35);
      const before = { data: await h.snapshot(), progress: await h.lib.snapshotProgressState() };
      const captured = await h.flow.captureCloudResponseContext(h.owner.ownerId, h.owner.bindingId, () => true);
      const results = await Promise.all([1, 2].map(() => h.repo.initializeProgressWorkspace(h.owner.ownerId, h.owner.bindingId, captured.guard)));
      return { before, after: { data: await h.snapshot(), progress: await h.lib.snapshotProgressState() }, results,
        pushes: h.pushCalls, reads: h.readCalls };
    });
    expect(result.results).toEqual([{ status: "ready", initialized: false }, { status: "ready", initialized: false }]);
    expect(result.after).toEqual(result.before); expect(result.pushes).toEqual([]); expect(result.reads).toEqual([]);
  });

  for (const change of ["owner", "binding", "generation", "same owner reauth", "switching", "transition", "different scope", "malformed scope", "orphan desired", "orphan attempt", "orphan fence"]) {
    test(`Progress auto: workspace initialization rejects ${change} and preserves all records`, async ({ page }) => {
      const result = await page.evaluate(async change => {
        const context = LingoFlowArticleSyncApp.getResolutionContext();
        const captured = await h.flow.captureCloudResponseContext(h.owner.ownerId, h.owner.bindingId,
          () => LingoFlowArticleSyncApp.isResolutionContextCurrent(context));
        if (change === "owner") h.authState.ownerId = "another-owner";
        if (change === "binding") await h.raw("control", tx => tx.objectStore("control").put({ key: "workspace-binding", ...h.owner, bindingId: "changed" }));
        if (change === "generation") h.articleGeneration++;
        if (change === "same owner reauth") h.authEvent();
        if (change === "switching") h.lib.setAccountSwitchWriteBlocked(true);
        if (change === "orphan desired") await h.raw("progressDesired", tx => tx.objectStore("progressDesired").put({ ...h.owner, articleId: h.article.id }));
        if (change === "orphan attempt") await h.raw("progressCloudAttempts", tx => tx.objectStore("progressCloudAttempts").put({ ...h.owner, articleId: h.article.id, attemptId: "preserve" }));
        if (change === "orphan fence") {
          const db = await h.lib.openDatabase();
          await new Promise(resolve => {
            const tx = db.transaction("progressFences", "readwrite"), store = tx.objectStore("progressFences");
            const request = store.get(h.article.id);
            request.onsuccess = () => store.put({ ...request.result, action: { actionId: "preserve" } });
            tx.oncomplete = resolve;
          });
        }
        if (["transition", "different scope", "malformed scope"].includes(change)) {
          const db = await h.lib.openDatabase();
          await new Promise((resolve, reject) => {
            const tx = db.transaction("progressControl", "readwrite");
            tx.objectStore("progressControl").put(change === "transition" ? { key: "workspace-transition" }
              : change === "malformed scope" ? { key: "workspace", ...h.owner }
                : { key: "workspace", ownerId: "another-owner", bindingId: "other", scopeToken: "preserve" });
            tx.oncomplete = resolve; tx.onabort = () => reject(tx.error);
          });
        }
        const before = { data: await h.snapshot(), progress: await h.lib.snapshotProgressState() };
        const initialized = await h.repo.initializeProgressWorkspace(h.owner.ownerId, h.owner.bindingId, captured.guard);
        return { before, after: { data: await h.snapshot(), progress: await h.lib.snapshotProgressState() }, initialized, pushes: h.pushCalls };
      }, change);
      expect(result.initialized.status).toBe("blocked"); expect(result.after).toEqual(result.before);
      expect(result.pushes).toEqual([]);
    });
  }

  for (const change of ["generation", "same owner reauth", "account", "lost binding barrier"]) {
    test(`Progress auto: workspace initialization rolls back a queued metadata add on ${change}`, async ({ page }) => {
      const result = await page.evaluate(async change => {
        const context = LingoFlowArticleSyncApp.getResolutionContext();
        const captured = await h.flow.captureCloudResponseContext(h.owner.ownerId, h.owner.bindingId,
          () => LingoFlowArticleSyncApp.isResolutionContextCurrent(context));
        const db = await h.repo.openDatabase(), transaction = db.transaction.bind(db);
        let barrier, injected = 0;
        db.transaction = (stores, mode, ...args) => {
          const tx = transaction(stores, mode, ...args);
          if (mode === "readonly" && stores.length === 3 && stores.includes("progressDesired")) barrier = tx;
          return tx;
        };
        const add = IDBObjectStore.prototype.add;
        IDBObjectStore.prototype.add = function(value, ...args) {
          const request = add.call(this, value, ...args);
          if (this.name === "progressControl" && value.key === "workspace") {
            injected++;
            if (change === "generation") h.articleGeneration++;
            if (change === "same owner reauth") h.authEvent();
            if (change === "account") h.authEvent("authenticated", "another-owner");
            if (change === "lost binding barrier") barrier.abort();
          }
          return request;
        };
        const before = { data: await h.snapshot(), progress: await h.lib.snapshotProgressState() };
        const initialized = await h.repo.initializeProgressWorkspace(h.owner.ownerId, h.owner.bindingId, captured.guard);
        return { before, after: { data: await h.snapshot(), progress: await h.lib.snapshotProgressState() }, initialized, injected, pushes: h.pushCalls };
      }, change);
      expect(result.injected).toBe(1); expect(result.initialized.status).toBe("blocked");
      expect(result.after).toEqual(result.before); expect(result.pushes).toEqual([]);
    });
  }

  for (const dependency of ["repository", "library"]) {
    test(`Progress auto: workspace initialization refuses a mixed runtime missing ${dependency} API`, async ({ page }) => {
      const before = await page.evaluate(async dependency => {
        if (dependency === "repository") window.LingoFlowSyncStateRepository = { ...h.repo, initializeProgressWorkspace: undefined };
        else window.LingoFlowArticleLibrary = { ...h.lib, initializeProgressWorkspace: undefined };
        return { data: await h.snapshot(), progress: await h.lib.snapshotProgressState(), storage: { ...localStorage } };
      }, dependency);
      await page.click("#homeSettingsButton");
      await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"workspaceInitialization":"runtime-api-missing"');
      expect(await page.evaluate(async () => ({ data: await h.snapshot(), progress: await h.lib.snapshotProgressState(), storage: { ...localStorage } })))
        .toEqual(before);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    });
  }

  test("Progress auto: workspace initialization failure and original size/fence filters remain blocking", async ({ page }) => {
    await page.evaluate(() => {
      window.LingoFlowArticleLibrary = { ...h.lib, initializeProgressWorkspace: async () => { throw new Error("mock unavailable"); } };
    });
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"workspaceInitialization":"workspace-unavailable"');
    expect(await page.evaluate(() => h.lib.snapshotProgressState())).toMatchObject({ scope: null });
    await page.evaluate(async () => {
      window.LingoFlowArticleLibrary = h.lib;
      const oversized = await h.lib.createArticle({ content: "a".repeat(1048577) });
      const deleted = await h.lib.createArticle({ content: "Deleted Article" });
      await h.lib.updateArticle(deleted.id, { deletedAt: new Date().toISOString() });
      const db = await h.lib.openDatabase();
      await new Promise(resolve => {
        const tx = db.transaction("progressFences", "readwrite");
        tx.objectStore("progressFences").delete(h.article.id); tx.oncomplete = resolve;
      });
      window.excludedArticles = [oversized.id, deleted.id, h.article.id];
      await LingoFlowProgressTrialUI.refresh();
    });
    await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"stage":"complete"');
    expect(await page.evaluate(() => ({ candidates: [...document.getElementById("progressTrialArticleSelect").options].filter(option => option.value).length,
      pushes: h.pushCalls, reads: h.readCalls, storageFlags: ["read", "create", "upload", "restore"].map(name => localStorage.getItem(`lingoflow_progress_${name}_dev`)) })))
      .toEqual({ candidates: 0, pushes: [], reads: [], storageFlags: [null, null, null, null] });
  });

  for (const status of ["ready", "scope-missing", "scope-mismatch", "fence-missing"]) {
    test(`Progress auto: trial choice diagnostics report ${status} without changing selection or data`, async ({ page }) => {
      const before = await page.evaluate(async status => {
        await h.lib.getProgressContext(h.article.id, h.owner);
        const target = { ...h.article, id: "article:1f7ee709-a520-4ff5-9391-89e3c3d4436a" };
        if (status !== "ready") Object.defineProperty(target, "content", { get() { throw new Error("diagnostics must not inspect content"); } });
        window.choiceReads = [];
        window.LingoFlowArticleLibrary = { ...h.lib, listArticles: async () => [target],
          getProgressContext: async (id, owner, options) => {
            if (id !== target.id) return h.lib.getProgressContext(id, owner, options);
            choiceReads.push({ id, ownerMatched: owner.ownerId === h.owner.ownerId, options });
            return status === "ready" ? { status, article: target } : { status };
          } };
        return { snapshot: await h.snapshot(), storage: { ...localStorage } };
      }, status);
      await page.click("#homeSettingsButton");
      await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"stage":"complete"');
      const after = await page.evaluate(async () => ({ snapshot: await h.snapshot(), storage: { ...localStorage },
        diagnostic: JSON.parse(document.getElementById("progressTrialChoiceDiagnostic").textContent.split("：")[1]),
        count: [...document.getElementById("progressTrialArticleSelect").options].filter(option => option.value).length,
        reads: choiceReads, pushes: h.pushCalls, cloudReads: h.readCalls }));
      expect(after.snapshot).toEqual(before.snapshot); expect(after.storage).toEqual(before.storage);
      expect(after.diagnostic).toMatchObject({ localRecord: "present", ownerMatched: true, context: status,
        included: status === "ready", listUpdated: true, finalScopeMatched: true, exception: "none",
        size: status === "ready" ? "valid" : "not-checked" });
      expect(after.count).toBe(status === "ready" ? 1 : 0);
      expect(after.reads).toEqual([{ id: "article:1f7ee709-a520-4ff5-9391-89e3c3d4436a", ownerMatched: true,
        options: { initialize: false } }]);
      expect(after.pushes).toEqual([]); expect(after.cloudReads).toEqual([]);
    });
  }

  test("Progress auto: trial choice diagnostics redact exceptions and keep loading failures fail-closed", async ({ page }) => {
    const before = await page.evaluate(async () => {
      window.LingoFlowArticleLibrary = { ...h.lib,
        listArticles: async () => [{ id: "article:1f7ee709-a520-4ff5-9391-89e3c3d4436a" }],
        getProgressContext: async () => { throw new TypeError("secret-marker raw response and stack must stay private"); } };
      return { snapshot: await h.snapshot(), storage: { ...localStorage } };
    });
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialChoiceDiagnostic")).toContainText('"exception":"TypeError"');
    const after = await page.evaluate(async () => ({ snapshot: await h.snapshot(), storage: { ...localStorage },
      diagnostic: document.getElementById("progressTrialChoiceDiagnostic").textContent,
      count: [...document.getElementById("progressTrialArticleSelect").options].filter(option => option.value).length,
      pushes: h.pushCalls, cloudReads: h.readCalls }));
    expect(after.snapshot).toEqual(before.snapshot); expect(after.storage).toEqual(before.storage);
    expect(after.diagnostic).toContain('"stage":"progress-context-read"');
    expect(after.diagnostic).toContain('"listUpdated":false');
    expect(after.diagnostic).not.toContain("secret-marker"); expect(after.diagnostic).not.toContain("stack");
    expect(after.count).toBe(0); expect(after.pushes).toEqual([]); expect(after.cloudReads).toEqual([]);
  });

  test("Progress auto: trial stays hidden on non-local or non-development origins", async () => {
    const vm = require("node:vm"), fs = require("node:fs");
    const source = fs.readFileSync(require("node:path").join(__dirname, "../js/progress-sync-trial-ui.js"), "utf8");
    for (const location of [{ protocol: "https:", hostname: "lingoflow.example", port: "" },
      { protocol: "http:", hostname: "localhost.example", port: "4173" },
      { protocol: "http:", hostname: "127.0.0.1", port: "8080" }]) {
      const nodes = new Map();
      const document = { getElementById: id => {
        if (!nodes.has(id)) nodes.set(id, { hidden: true, textContent: "", addEventListener() {} });
        return nodes.get(id);
      } };
      const window = { addEventListener() {},
        LingoFlowSupabaseAuth: { getState: () => ({ status: "authenticated", user: { id: "test-owner" } }) },
        LingoFlowProgressReadApp: { constants: { TEST_OWNER: "test-owner" } } };
      vm.runInNewContext(source, { document, window, location });
      await window.LingoFlowProgressTrialUI.refresh();
      expect(nodes.get("progressTrialSection").hidden).toBe(true);
    }
  });

  test("Progress auto: trial displays compatible cached checkpoint and covered history is not unsynced", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: "revision:10",
        cursor: "cursor:10", parentReadingEpoch: h.epoch, contentFingerprint: h.fp,
        checkpoint: { progress: 0.2, paragraphIndex: 2 } });
      const attempt = await h.sent(0.3, 3);
      await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId, h.success(attempt));
      const before = await h.snapshot();
      await LingoFlowProgressTrialUI.refresh();
      return { before, after: await h.snapshot(),
        safety: document.getElementById("progressTrialSafety").textContent,
        cloud: document.getElementById("progressTrialCloud").textContent };
    });
    expect(result.after).toEqual(result.before);
    expect(result.safety).toContain("未发现已落盘");
    expect(result.cloud).toContain("30% · 第 4 段 · 版本 11");
    expect(result.cloud).not.toContain("当前不可用");
  });

  test("Progress auto: trial cannot configure or bypass a missing write allowlist", async ({ page }) => {
    const result = await page.evaluate(async () => {
      const key = LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY;
      localStorage.removeItem(key);
      const before = await h.snapshot();
      await LingoFlowProgressTrialUI.refresh();
      return { before, after: await h.snapshot(), key: localStorage.getItem(key),
        safety: document.getElementById("progressTrialSafety").textContent, calls: h.pushCalls };
    });
    expect(result.after).toEqual(result.before); expect(result.key).toBeNull();
    expect(result.safety).toContain("所有阅读进度上传均被禁止"); expect(result.calls).toEqual([]);
  });

  for (const kind of ["unknown", "absence", "movement", "UNKNOWN attempt", "conflict", "parent mismatch"]) {
    test(`Progress auto: trial safely reports ${kind} without allowing startup`, async ({ page }) => {
      const result = await page.evaluate(async kind => {
        await h.lib.getProgressContext(h.article.id, h.owner);
        if (kind === "absence") await h.repo.recordProgressRemoteObservation(...h.args, { kind: "absent",
          evidence: { kind: "completed-inventory-catchup", highWaterCursor: "cursor:0", throughCursor: "cursor:0" } });
        else if (kind !== "unknown") {
          await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: "revision:5",
            cursor: "cursor:10", parentReadingEpoch: kind === "parent mismatch"
              ? "99999999-2222-4333-8444-555555555555" : h.epoch,
            contentFingerprint: h.fp, checkpoint: { progress: 0.284313, paragraphIndex: 6 } });
          if (kind === "movement") await h.movement(0.4);
          if (kind === "UNKNOWN attempt") await h.sent(0.4);
          if (kind === "conflict") await h.repo.captureArticleRuntimeIssue({ ...h.owner, articleId: h.article.id,
            reason: "revision-conflict", remoteCursor: "cursor:1", remoteRevision: "revision:1", localProjection: null, remoteProjection: null });
        }
        const before = await h.snapshot();
        await LingoFlowProgressTrialUI.refresh();
        return { before, after: await h.snapshot(),
          cloud: document.getElementById("progressTrialCloud").textContent,
          safety: document.getElementById("progressTrialSafety").textContent,
          disabled: document.getElementById("progressTrialStart").disabled, pushes: h.pushCalls, reads: h.readCalls };
      }, kind);
      expect(result.after).toEqual(result.before); expect(result.disabled).toBe(false);
      expect(result.pushes).toEqual([]); expect(result.reads).toEqual([]);
      if (kind === "absence") expect(result.cloud).toContain("已验证云端尚无进度");
      if (kind === "unknown") expect(result.cloud).toContain("尚无可信");
      if (kind === "movement") expect(result.safety).toContain("本地阅读进度待同步");
      if (kind === "UNKNOWN attempt") expect(result.safety).toContain("尚未确认");
      if (kind === "conflict") expect(result.safety).toContain("冲突");
      if (kind === "parent mismatch") {
        expect(result.cloud).toContain("当前不可用"); expect(result.safety).toContain("兼容性尚未确认");
      }
    });
  }

  test("Progress auto: trial discards delayed state on account switch", async ({ page }) => {
    await page.evaluate(async () => {
      await h.lib.getProgressContext(h.article.id, h.owner);
      const repo = LingoFlowSyncStateRepository;
      window.releaseTrialRead = null;
      window.LingoFlowSyncStateRepository = { ...repo, getProgressCausalSnapshot: async (...args) => {
        await new Promise(resolve => { window.releaseTrialRead = resolve; });
        return repo.getProgressCausalSnapshot(...args);
      } };
      window.trialRead = LingoFlowProgressTrialUI.refresh();
    });
    await expect.poll(() => page.evaluate(() => typeof releaseTrialRead)).toBe("function");
    await page.evaluate(async () => {
      h.authEvent("authenticated", "another-owner");
      releaseTrialRead(); await trialRead;
    });
    await expect(page.locator("#progressTrialSection")).toBeHidden();
    await expect(page.locator("#progressTrialArticleId")).toHaveText("");
    await expect(page.locator("#progressTrialCloud")).toHaveText("");
  });

  test("Progress auto: trial pause cancels queued upload and preserves all durable data and allowlist", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto();
      localStorage.setItem(LingoFlowProgressRestoreApp.constants.RESTORE_FLAG, "1");
      await h.movement(0.35);
    });
    await expect.poll(() => page.evaluate(() => LingoFlowProgressUploadApp.getState(h.article.id).queued)).toBe(true);
    const before = await page.evaluate(() => h.snapshot());
    await page.click("#homeSettingsButton");
    await page.click("#progressTrialPause");
    await expect(page.locator("#progressTrialFeedback")).toContainText("四项实验功能已关闭");
    await page.waitForTimeout(850);
    const after = await page.evaluate(async () => ({ snapshot: await h.snapshot(), pushes: h.pushCalls,
      flags: ["read", "create", "upload", "restore"].map(name => localStorage.getItem(`lingoflow_progress_${name}_dev`)),
      id: localStorage.getItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY),
      expectedId: h.article.id, status: LingoFlowProgressUploadApp.getState(h.article.id) }));
    expect(after.snapshot).toEqual(before); expect(after.pushes).toEqual([]);
    expect(after.flags).toEqual(["0", "0", "0", "0"]);
    expect(after.id).toBe(after.expectedId); expect(after.status.status).toBe("inactive");
  });

  test("Progress auto: trial pause reports storage failure rather than falsely claiming OFF", async ({ page }) => {
    await page.evaluate(() => {
      h.enableAuto();
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === LingoFlowProgressCreateApp.constants.AUTO_FLAG) throw new Error("mock denied, must not display raw error");
        return original.call(this, key, value);
      };
    });
    await page.click("#homeSettingsButton");
    await page.click("#progressTrialPause");
    await expect(page.locator("#progressTrialFeedback")).toContainText("未能确认所有开关已关闭");
    expect(await page.evaluate(() => localStorage.getItem(LingoFlowProgressCreateApp.constants.AUTO_FLAG))).toBe("1");
    await expect(page.locator("#progressTrialFeedback")).not.toContainText("mock denied");
  });

  test("Progress auto: trial pause preserves an already sent UNKNOWN attempt without retry", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto();
      h.pushReply = args => new Promise(resolve => {
        window.releasePausedPush = () => resolve(h.response(h.serverPush(args)));
      });
      await h.movement(0.35);
    });
    await expect.poll(() => page.evaluate(() => typeof window.releasePausedPush)).toBe("function");
    const before = await page.evaluate(() => h.snapshot());
    await page.click("#homeSettingsButton");
    await page.click("#progressTrialPause");
    await expect(page.locator("#progressTrialFeedback")).toContainText("已发出的请求无法撤回");
    await page.evaluate(() => releasePausedPush());
    await page.waitForTimeout(850);
    const result = await page.evaluate(async () => ({ snapshot: await h.snapshot(),
      attempts: await h.attempts(), calls: h.pushCalls.length, writes: h.serverWrites }));
    expect(result.snapshot).toEqual(before);
    expect(result.attempts).toHaveLength(1); expect(result.attempts[0].status).toBe("may_have_sent");
    expect(result.calls).toBe(1); expect(result.writes).toBe(1);
    await page.click("#progressTrialRefresh");
    await expect(page.locator("#progressTrialSafety")).toContainText("尚未确认");
    await expect(page.locator("#progressTrialStart")).toBeEnabled();
  });

  async function openTrialStart(page) {
    await page.evaluate(async () => {
      await h.lib.getProgressContext(h.article.id, h.owner);
      h.trialFlags = () => ["read", "create", "upload", "restore"].map(name =>
        localStorage.getItem(`lingoflow_progress_${name}_dev`));
    });
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialStart")).toBeEnabled();
  }

  test("Progress auto: trial start clean absence enables all flags but only NEW reading sends CREATE", async ({ page }) => {
    await openTrialStart(page);
    const before = await page.evaluate(() => h.snapshot());
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("试用已开启");
    const started = await page.evaluate(async () => ({ flags: h.trialFlags(), calls: h.pushCalls,
      attempts: await h.attempts(), desired: await h.repo.getProgressDesired(...h.args), article: await h.lib.getArticle(h.article.id),
      marker: localStorage.getItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY) }));
    expect(started.flags).toEqual(["1", "1", "1", "1"]); expect(started.marker).toMatch(/^active:/);
    expect(started.calls).toEqual([]); expect(started.attempts).toEqual([]); expect(started.desired.record).toBeNull();
    expect(started.article).toEqual(before.article);
    await page.evaluate(() => h.movement(0.35));
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(1);
    await expect.poll(() => page.evaluate(() => LingoFlowProgressUploadApp.getState(h.article.id).status)).toBe("succeeded");
    await page.click("#progressTrialPause");
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
  });

  test("Progress auto: trial start keeps a proven restored Resume and sends no echo", async ({ page }) => {
    await page.evaluate(async () => {
      await h.seedObservation(); await h.restore();
      for (const name of ["read", "create", "upload", "restore"]) localStorage.setItem(`lingoflow_progress_${name}_dev`, "0");
    });
    await openTrialStart(page);
    const before = await page.evaluate(() => h.snapshot());
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("试用已开启");
    expect(await page.evaluate(() => h.snapshot())).toEqual(before);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  for (const mode of ["confirmed", "covered confirmed", "unknown source", "UNKNOWN", "conflict", "CAS conflict", "pending", "imported Resume"]) {
    test(`Progress auto: trial start classifies ${mode} without deleting or replaying`, async ({ page }) => {
      await openTrialStart(page);
      const before = await page.evaluate(async mode => {
        if (mode !== "unknown source") await h.repo.recordProgressRemoteObservation(...h.args, {
          kind: "revision", revision: "revision:10", cursor: "cursor:10", parentReadingEpoch: h.epoch,
          contentFingerprint: h.fp, checkpoint: { progress: 0.2, paragraphIndex: 2 } });
        if (["confirmed", "unknown source"].includes(mode)) await h.movement(0.4);
        if (mode === "UNKNOWN") await h.sent(0.4);
        if (mode === "CAS conflict") {
          const attempt = await h.sent(0.4);
          await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId, { status: "conflict", reason: "revision-mismatch",
            mutationId: attempt.cloudMutationId, articleId: h.article.id, currentRevision: "revision:11", currentCursor: "cursor:11" });
        }
        if (mode === "pending") {
          const local = await h.lib.getProgressContext(h.article.id, h.owner);
          await h.repo.prepareProgressMovement({ ...h.owner, articleId: h.article.id,
            target: h.resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, h.fp), beforeResume: null,
            scope: local.scope, articleFence: local.fence });
        }
        if (mode === "covered confirmed") {
          const attempt = await h.sent(0.3, 3);
          const source = (await h.repo.getProgressDesired(...h.args)).record;
          const result = h.success(attempt);
          await h.repo.settleProgressCloudResult(...h.args, attempt.attemptId, result);
          await h.raw("progressDesired", tx => tx.objectStore("progressDesired").put(source));
          const { status, mutationId, ...row } = result; h.serverProgress = row;
        }
        if (mode === "conflict") await h.repo.captureArticleRuntimeIssue({ ...h.owner, articleId: h.article.id,
          reason: "revision-conflict", remoteCursor: "cursor:1", remoteRevision: "revision:1", localProjection: null, remoteProjection: null });
        if (mode === "imported Resume") await h.lib.updateArticleReading(h.article.id, {
          resume: h.resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, h.fp) });
        return h.snapshot();
      }, mode);
      await page.click("#progressTrialStart");
      await expect(page.locator("#progressTrialFeedback")).toContainText(mode === "covered confirmed" ? "试用已开启"
        : mode === "confirmed" ? "尚未上传" : mode === "unknown source" ? "来源或状态"
          : mode === "UNKNOWN" ? "结果尚未确认" : mode.includes("conflict") ? "冲突" : mode === "pending" ? "本地阅读保存" : "确认来源");
      expect(await page.evaluate(() => h.snapshot())).toEqual(before);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
      if (mode !== "covered confirmed") expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
    });
  }

  for (const change of ["account", "same owner reauth", "binding", "parent", "movement", "local Resume", "allowlist", "offline", "partial flags"]) {
    test(`Progress auto: trial start refuses ${change} changing during cloud verification`, async ({ page }) => {
      await openTrialStart(page);
      await page.evaluate(() => {
        const reply = h.reply;
        h.reply = (rpc, args) => rpc.endsWith("inventory") ? new Promise(resolve => {
          window.releaseTrialCloud = () => resolve(reply(rpc, args));
        }) : reply(rpc, args);
      });
      await page.click("#progressTrialStart");
      await expect.poll(() => page.evaluate(() => typeof window.releaseTrialCloud)).toBe("function");
      expect(await page.evaluate(() => h.trialFlags())).toEqual([null, null, null, null]);
      await page.evaluate(async change => {
        if (change === "account") h.authEvent("authenticated", "another-owner");
        if (change === "same owner reauth") h.authEvent();
        if (change === "binding") await h.raw("control", tx => tx.objectStore("control").put({
          key: "workspace-binding", ...h.owner, bindingId: "replacement-binding" }));
        if (change === "parent") h.articleGeneration++;
        if (change === "allowlist") localStorage.setItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY, "different-article");
        if (change === "partial flags") localStorage.setItem(LingoFlowProgressCreateApp.constants.AUTO_FLAG, "1");
        if (change === "movement") await h.movement(0.4);
        if (change === "local Resume") await h.lib.updateArticleReading(h.article.id, {
          resume: h.resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, h.fp) });
        if (change === "offline") h.reply = () => { throw new Error("mock offline"); };
        releaseTrialCloud();
      }, change);
      if (change !== "account") {
        await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
      }
      await expect.poll(() => page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    });
  }

  test("Progress auto: trial start repeated clicks coalesce and pause cancels the check", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      const reply = h.reply;
      h.reply = (rpc, args) => rpc.endsWith("inventory") ? new Promise(resolve => {
        window.releaseTrialCloud = () => resolve(reply(rpc, args));
      }) : reply(rpc, args);
      document.getElementById("progressTrialStart").click();
      document.getElementById("progressTrialStart").click();
    });
    await expect.poll(() => page.evaluate(() => h.readCalls.length)).toBe(1);
    await page.click("#progressTrialPause");
    await page.evaluate(() => releaseTrialCloud());
    await expect.poll(() => page.evaluate(() => localStorage.getItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY))).toBeNull();
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    await expect(page.locator("#progressTrialFeedback")).toContainText("四项实验功能已关闭");
  });

  test("Progress auto: trial start rejects Reader writes even after flush cleared dirty", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(async () => {
      await openSavedArticle(h.article.id);
      const flow = LingoFlowProgressLocalDesired;
      window.LingoFlowProgressLocalDesired = { ...flow, writeRealMovement: () => new Promise(resolve => {
        window.releaseTrialMovement = () => resolve({ status: "local-only", article: h.article });
      }) };
      readingProgressSession.resumeDesired = { articleId: h.article.id, progress: 0.4, paragraphIndex: 4 };
      readingProgressSession.resumeDirty = true;
      void flushReadingProgress();
    });
    await expect.poll(() => page.evaluate(() => typeof window.releaseTrialMovement)).toBe("function");
    await page.evaluate(() => openSettings());
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("尚未保存");
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    expect(await page.evaluate(() => h.trialFlags())).toEqual([null, null, null, null]);
    await page.evaluate(async () => { releaseTrialMovement(); await readingProgressWriteQueue; });
  });

  test("Progress auto: trial start rolls back partial flag writes and leftover marker blocks direct dispatch", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === LingoFlowProgressCreateApp.constants.AUTO_FLAG && value === "1") throw new Error("mock storage failure");
        return original.call(this, key, value);
      };
    });
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    const blocked = await page.evaluate(async () => {
      localStorage.setItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY, "interrupted-start");
      const service = LingoFlowProgressSyncCloudService.create({ fetchImpl: () => { throw new Error("must not send"); } });
      return service.dispatch(...h.args, "unused", () => true, new AbortController().signal);
    });
    expect(blocked.reason).toBe("article-write-not-allowed");
  });

  for (const kind of ["SyncDB writer-first", "LibraryDB writer-first", "lost barrier"]) {
    test(`Progress auto: trial start final barriers reject ${kind}`, async ({ page }) => {
      await openTrialStart(page);
      await page.evaluate(kind => {
        if (kind === "SyncDB writer-first") {
          const repo = LingoFlowSyncStateRepository;
          window.LingoFlowSyncStateRepository = { ...repo, activateProgressTrial: async (...args) => {
            await h.movement(0.4);
            return repo.activateProgressTrial(...args);
          } };
        } else {
          const lib = LingoFlowArticleLibrary;
          if (kind === "lost barrier") {
            void h.repo.openDatabase().then(db => {
              const transaction = db.transaction.bind(db);
              db.transaction = (stores, mode, ...rest) => {
                const tx = transaction(stores, mode, ...rest);
                if (mode === "readonly" && stores.length === 6 && stores.includes("progressCloudAttempts")) window.trialBarrier = tx;
                return tx;
              };
            });
          }
          window.LingoFlowArticleLibrary = { ...lib, withProgressTrialState: async (...args) => {
            if (kind === "lost barrier") trialBarrier.abort();
            else await lib.updateArticleReading(h.article.id, { resume: h.resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, h.fp) });
            return lib.withProgressTrialState(...args);
          } };
        }
      }, kind);
      await page.click("#progressTrialStart");
      await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
      expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
      if (kind !== "lost barrier") {
        expect(await page.evaluate(async () => (await h.lib.getArticle(h.article.id)).reading.resume.progress)).toBe(0.4);
      }
    });
  }

  test("Progress auto: trial start selector uses exact Article ID and cannot change scope while active", async ({ page }) => {
    await openTrialStart(page);
    const second = await page.evaluate(async () => {
      const article = await h.lib.createArticle({ title: "Another test", content: "Another English test article." });
      await h.lib.getProgressContext(article.id, h.owner);
      await LingoFlowProgressTrialUI.refresh();
      return article.id;
    });
    await expect(page.locator(`#progressTrialArticleSelect option[value="${second}"]`)).toHaveCount(1);
    await page.selectOption("#progressTrialArticleSelect", second);
    await page.click("#progressTrialChoose");
    expect(await page.evaluate(() => localStorage.getItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY))).toBe(second);
    await page.selectOption("#progressTrialArticleSelect", await page.evaluate(() => h.article.id));
    await page.click("#progressTrialChoose");
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("试用已开启");
    await expect(page.locator("#progressTrialChoose")).toBeDisabled();
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  for (const configured of [null, "wrong-article-id"]) test(`Progress auto: trial start rejects missing or wrong ID ${configured}`, async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(id => {
      const key = LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY;
      if (id === null) localStorage.removeItem(key); else localStorage.setItem(key, id);
    }, configured);
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
    expect(await page.evaluate(() => h.trialFlags().some(value => value === "1"))).toBe(false);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  test("Progress auto: trial start rollback failure retains durable write blocker until explicit pause", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      window.originalTrialSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === LingoFlowProgressCreateApp.constants.AUTO_FLAG) {
          if (value === "1") originalTrialSet.call(this, key, value);
          throw new Error("mock storage refused rollback");
        }
        return originalTrialSet.call(this, key, value);
      };
    });
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("存储权限");
    const stopped = await page.evaluate(() => ({ flags: h.trialFlags(),
      marker: localStorage.getItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY),
      allowed: LingoFlowProgressSyncCloudService.isArticleWriteAllowed(h.article.id), calls: h.pushCalls }));
    expect(stopped.flags).toEqual(["0", "0", "1", "0"]);
    expect(stopped.marker).toBeTruthy(); expect(stopped.allowed).toBe(false); expect(stopped.calls).toEqual([]);
    await page.evaluate(() => { Storage.prototype.setItem = originalTrialSet; });
    await page.click("#progressTrialPause");
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
    expect(await page.evaluate(() => localStorage.getItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY))).toBeNull();
  });

  test("Progress auto: trial start holds BOTH barriers through the configuration cut without deadlocking writers", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(async () => {
      const syncDB = await h.repo.openDatabase(), libraryDB = await h.lib.openDatabase();
      window.trialOrder = [];
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        const result = original.call(this, key, value);
        if (key === LingoFlowProgressCreateApp.constants.AUTO_FLAG && value === "1") {
          if (LingoFlowProgressSyncCloudService.isArticleWriteAllowed(h.article.id)) throw new Error("provisional flags must not authorize writes");
          trialOrder.push("arming");
          for (const [db, store, label] of [[syncDB, "progressDesired", "sync-writer"], [libraryDB, "articles", "library-writer"]]) {
            const tx = db.transaction(store, "readwrite");
            tx.objectStore(store).get(store === "articles" ? h.article.id : h.args);
            tx.oncomplete = () => trialOrder.push(label);
          }
        }
        if (key === LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY && value.startsWith("active:")) trialOrder.push("grant");
        return result;
      };
    });
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("试用已开启");
    await expect.poll(() => page.evaluate(() => trialOrder.length)).toBe(4);
    const order = await page.evaluate(() => trialOrder);
    expect(order[0]).toBe("arming"); expect(order[3]).toBe("grant");
    expect(order).toContain("sync-writer"); expect(order).toContain("library-writer");
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  test("Progress auto: trial start stays disabled without browser coordination support", async ({ page }) => {
    await page.evaluate(() => Object.defineProperty(navigator, "locks", { configurable: true, value: undefined }));
    await page.click("#homeSettingsButton");
    await expect(page.locator("#progressTrialStart")).toBeDisabled();
    await expect(page.locator("#progressTrialStartReason")).toContainText("暂不支持安全启动");
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  test("Progress auto: trial start late status rendering cannot overwrite a newer pause", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      const repo = LingoFlowSyncStateRepository;
      window.LingoFlowSyncStateRepository = { ...repo, getProgressCausalSnapshot: async (...args) => {
        if (h.trialFlags().every(value => value === "1")) {
          await new Promise(resolve => { window.releaseTrialStatus = resolve; });
        }
        return repo.getProgressCausalSnapshot(...args);
      } };
    });
    await page.click("#progressTrialStart");
    await expect.poll(() => page.evaluate(() => typeof window.releaseTrialStatus)).toBe("function");
    await page.click("#progressTrialPause");
    await page.evaluate(() => releaseTrialStatus());
    await expect(page.locator("#progressTrialFeedback")).toContainText("四项实验功能已关闭");
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  for (const change of ["same owner reauth", "account", "workspace", "pause", "final-check", "rollback failure"]) {
    test(`Progress auto: trial P1 post-arming ${change} leaves zero actual Push`, async ({ page }) => {
      await openTrialStart(page);
      await page.evaluate(change => {
        window.p1Injected = 0;
        const library = LingoFlowArticleLibrary;
        window.LingoFlowArticleLibrary = { ...library, withProgressTrialState: async (...args) => {
          const result = await library.withProgressTrialState(...args);
          if (result.status !== "started") return result;
          p1Injected++;
          if (change === "rollback failure") {
            const original = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
              if (String(key).startsWith("lingoflow_progress_")) throw new Error("mock post-arming storage failure");
              return original.call(this, key, value);
            };
          }
          if (["same owner reauth", "rollback failure"].includes(change)) h.authEvent();
          if (change === "account") h.authEvent("authenticated", "another-owner");
          if (change === "pause") document.getElementById("progressTrialPause").click();
          if (change === "workspace") await h.raw("control", tx => tx.objectStore("control").put({
            key: "workspace-binding", ...h.owner, bindingId: "replacement-binding" }));
          if (change === "final-check") h.articleGeneration++;
          return result;
        } };
      }, change);
      const before = await page.evaluate(() => h.lib.getArticle(h.article.id));
      await page.click("#progressTrialStart");
      await expect.poll(() => page.evaluate(() => p1Injected)).toBe(1);
      if (!["account", "pause"].includes(change)) await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
      if (change === "pause") await expect(page.locator("#progressTrialFeedback")).toContainText("四项实验功能已关闭");
      if (change === "account") await expect(page.locator("#progressTrialSection")).toBeHidden();
      const failed = await page.evaluate(async () => ({ flags: h.trialFlags(),
        allowed: LingoFlowProgressSyncCloudService.isArticleWriteAllowed(h.article.id),
        marker: localStorage.getItem(LingoFlowProgressSyncCloudService.constants.TRIAL_START_KEY),
        article: await h.lib.getArticle(h.article.id), attempts: await h.attempts() }));
      expect(failed.article).toEqual(before);
      if (change === "rollback failure") {
        expect(failed.flags).toEqual(["1", "1", "1", "1"]);
        expect(failed.marker).toBeTruthy(); expect(failed.allowed).toBe(false);
      } else expect(failed.flags).toEqual(["0", "0", "0", "0"]);
      if (change !== "workspace") {
        await page.evaluate(() => h.movement(0.35));
        await page.waitForTimeout(900);
      }
      expect(await page.evaluate(() => h.pushCalls.length)).toBe(0);
      if (change === "rollback failure") {
        const finalGate = await page.evaluate(async () => {
          const calls = [];
          const service = LingoFlowProgressSyncCloudService.create({ fetchImpl: (...args) => { calls.push(args); } });
          const response = await service.dispatch(...h.args, "unused", () => true, new AbortController().signal);
          return { reason: response.reason, count: calls.length };
        });
        expect(finalGate).toEqual({ reason: "article-write-not-allowed", count: 0 });
      }
    });
  }

  test("Progress auto: trial P1 final result is checked again even after provisional started", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      const repo = LingoFlowSyncStateRepository;
      window.LingoFlowSyncStateRepository = { ...repo, activateProgressTrial: async (...args) => {
        const result = await repo.activateProgressTrial(...args);
        if (result.status === "started") h.authEvent();
        return result;
      } };
    });
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["0", "0", "0", "0"]);
    await page.evaluate(() => h.movement(0.35)); await page.waitForTimeout(900);
    expect(await page.evaluate(() => h.pushCalls.length)).toBe(0);
  });

  test("Progress auto: trial P1 final permission invalidation blocks writes even with all flags ON", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      const cloud = LingoFlowProgressSyncCloudService;
      window.LingoFlowProgressSyncCloudService = { ...cloud, beginTrialStart: options => {
        const permit = cloud.beginTrialStart(options);
        return { finalize() {
          const finalized = permit.finalize();
          const original = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (String(key).startsWith("lingoflow_progress_")) throw new Error("mock denial");
            return original.call(this, key, value);
          };
          h.authEvent();
          return finalized;
        } };
      } };
    });
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
    expect(await page.evaluate(() => h.trialFlags())).toEqual(["1", "1", "1", "1"]);
    expect(await page.evaluate(() => LingoFlowProgressSyncCloudService.isArticleWriteAllowed(h.article.id))).toBe(false);
    await page.evaluate(() => h.movement(0.35)); await page.waitForTimeout(900);
    expect(await page.evaluate(() => h.pushCalls.length)).toBe(0);
  });

  test("Progress auto: trial P1 delayed transport rechecks revoked permit at the LAST HTTP boundary", async ({ page }) => {
    await openTrialStart(page);
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialFeedback")).toContainText("试用已开启");
    await page.evaluate(async () => {
      LingoFlowProgressUploadApp.dispose();
      await h.movement(0.35);
      const prepared = await h.flow.prepareAutoCloudAttempt(...h.args);
      if (prepared.status !== "prepared") throw new Error("mock proposal not ready");
      await h.flow.reserveCloudAttemptForDispatch(...h.args, prepared.attempt.attemptId);
      h.authState.sessionHook = () => new Promise(resolve => { window.releaseP1Transport = resolve; });
      window.directP1Calls = 0;
      const service = LingoFlowProgressSyncCloudService.create({ fetchImpl: async () => {
        directP1Calls++;
        return h.response(h.success(prepared.attempt));
      } });
      window.p1Transport = service.dispatch(...h.args, prepared.attempt.attemptId, () => true, new AbortController().signal);
    });
    await expect.poll(() => page.evaluate(() => typeof window.releaseP1Transport)).toBe("function");
    const result = await page.evaluate(async () => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (String(key).startsWith("lingoflow_progress_")) throw new Error("mock blocked all rollback writes");
        return original.call(this, key, value);
      };
      h.authEvent(); releaseP1Transport();
      const response = await p1Transport;
      return { response, calls: directP1Calls, flags: h.trialFlags(), attempts: await h.attempts() };
    });
    expect(result.flags).toEqual(["1", "1", "1", "1"]);
    expect(result.calls).toBe(0);
    expect(result.response.reason).toBe("article-write-not-allowed");
    expect(result.attempts[0].status).toBe("may_have_sent");
  });

  test("Progress auto: trial P1 concurrent start lock cannot arm a second operation", async ({ page }) => {
    await openTrialStart(page);
    await page.evaluate(() => {
      void navigator.locks.request("lingoflow:progress-trial-start", async () => {
        window.p1LockHeld = true;
        await new Promise(resolve => { window.releaseP1Lock = resolve; });
      });
    });
    await expect.poll(() => page.evaluate(() => window.p1LockHeld)).toBe(true);
    await page.click("#progressTrialStart");
    await expect(page.locator("#progressTrialStatus")).toHaveText("需处理：尚未启动");
    expect(await page.evaluate(() => h.trialFlags())).toEqual([null, null, null, null]);
    expect(await page.evaluate(() => h.readCalls.length + h.pushCalls.length)).toBe(0);
    await page.evaluate(() => releaseP1Lock());
  });

  test("Progress read: default OFF and non-test owners make zero Progress requests", async ({ page }) => {
    const result = await page.evaluate(async () => {
      const before = await h.snapshot();
      h.activate(); await h.read();
      h.enable(); h.authState.ownerId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
      h.activate(); const result = await h.read();
      return { before, after: await h.snapshot(), calls: h.readCalls, result };
    });
    expect(result.calls).toEqual([]);
    expect(result.after).toEqual(result.before);
    expect(result.result.status).toBe("inactive");
  });

  test("Progress read: product Article-ready event persists only a verified Observation", async ({ page }) => {
    const before = await page.evaluate(async () => { const before = await h.snapshot(); h.enable(); h.activate(); return before; });
    await expect.poll(() => page.evaluate(() => LingoFlowProgressReadApp.getState().status)).toBe("ready");
    const after = await page.evaluate(async () => ({ snapshot: await h.snapshot(), calls: h.readCalls,
      observation: await h.observation() }));
    expect(after.observation).toMatchObject({ kind: "revision", revision: "revision:10", checkpoint: { progress: 0.35, paragraphIndex: 4 } });
    expect(after.snapshot.article).toEqual(before.article);
    for (const store of Object.keys(before.records).filter(key => key !== "progressRemoteObservations")) {
      expect(after.snapshot.records[store]).toEqual(before.records[store]);
    }
    expect(after.calls.map(call => call.rpc)).toEqual(["lingoflow_progress_sync_inventory", "lingoflow_progress_sync_pull"]);
    expect(after.calls.every(call => call.args.p_expected_owner_id === before.records.control.find(row => row.key === "workspace-binding").ownerId)).toBe(true);
  });

  test("Progress read: absence requires completed inventory AND catch-up", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.reply = rpc => h.response(rpc.endsWith("inventory")
        ? h.inventory([], { highWaterCursor: "cursor:0" }) : h.pull([], { nextCursor: "cursor:0" }));
      await h.read(); return { observation: await h.observation(), calls: h.readCalls };
    });
    expect(result.observation).toEqual({ kind: "absent", evidence: {
      kind: "completed-inventory-catchup", highWaterCursor: "cursor:0", throughCursor: "cursor:0"
    } });
    expect(result.calls).toHaveLength(2);
  });

  test("Progress read: catch-up recovers an inventory omission and uses revision order, never max(progress)", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable();
      h.reply = (rpc, args) => h.response(rpc.endsWith("inventory") ? h.inventory([])
        : args.p_after_cursor === "cursor:10" ? h.pull([h.readRow({ cursor: "cursor:11", revision: "revision:11", progress: 0.8 })], { hasMore: true })
          : h.pull([h.readRow({ cursor: "cursor:12", revision: "revision:12", progress: 0.3 })]));
      await h.read(); return { observation: await h.observation(), calls: h.readCalls };
    });
    expect(result.observation).toMatchObject({ kind: "revision", revision: "revision:12", checkpoint: { progress: 0.3 } });
    expect(result.calls).toHaveLength(3);
  });

  test("Progress read: inventory pages retain one high-water before pull", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable();
      h.reply = (rpc, args) => h.response(rpc.endsWith("pull") ? h.pull()
        : args.p_after_article_id === null ? h.inventory([h.readRow({ articleId: "other-article", cursor: "cursor:1" })], { hasMore: true })
          : h.inventory());
      await h.read(); return { calls: h.readCalls, observation: await h.observation() };
    });
    expect(result.calls[1].args).toMatchObject({ p_after_article_id: "other-article", p_high_water_cursor: "cursor:10" });
    expect(result.calls[2].args.p_after_cursor).toBe("cursor:10");
    expect(result.observation.kind).toBe("revision");
  });

  for (const count of [200, 201, 650]) test(`Progress read: completes ${count} inventory rows and catch-up rows across batches`, async ({ page }) => {
    const result = await page.evaluate(async count => {
      h.enable();
      const inventory = Array.from({ length: count }, (_, index) => h.readRow({
        articleId: index === count - 1 ? h.article.id : "inventory:" + index,
        cursor: "cursor:" + (index + 1)
      }));
      const changes = Array.from({ length: count }, (_, index) => h.readRow({
        articleId: index === count - 1 ? h.article.id : "change:" + index, revision: "revision:11",
        cursor: "cursor:" + (count + index + 1), progress: 0.64
      }));
      h.reply = (rpc, args) => {
        if (rpc.endsWith("inventory")) {
          const start = inventory.findIndex(row => row.articleId === args.p_after_article_id) + 1;
          return h.response(h.inventory(inventory.slice(start, start + 10), {
            highWaterCursor: "cursor:" + count, hasMore: start + 10 < count
          }));
        }
        const start = Number(args.p_after_cursor.slice(7)) - count;
        return h.response(h.pull(changes.slice(start, start + 10), { hasMore: start + 10 < count }));
      };
      const read = await h.read();
      return { status: read.status, observation: await h.observation(), calls: h.readCalls.length };
    }, count);
    expect(result).toMatchObject({ status: "ready", calls: 2 * Math.ceil(count / 10),
      observation: { revision: "revision:11", checkpoint: { progress: 0.64 } } });
  });

  test("Progress read: owner change at a batch boundary never publishes partial inventory", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable();
      const before = await h.snapshot();
      h.reply = () => {
        const page = h.readCalls.length;
        if (page === 21) h.authState.ownerId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
        return h.response(h.inventory([h.readRow({ articleId: "row:" + page, cursor: "cursor:" + page })],
          { hasMore: true, highWaterCursor: "cursor:30" }));
      };
      const read = await h.read();
      return { result: read.status, calls: h.readCalls.length, unchanged: JSON.stringify(before) === JSON.stringify(await h.snapshot()) };
    });
    expect(result).toEqual({ result: "deferred", calls: 21, unchanged: true });
  });

  for (const fault of ["network", "403", "500", "bad-json", "bad-shape", "pull-failure", "incomplete-pages", "changed-high-water"]) {
    test(`Progress read: ${fault} is UNKNOWN, not absence, with no retries`, async ({ page }) => {
      const result = await page.evaluate(async fault => {
        h.enable(); const before = await h.snapshot();
        h.reply = (rpc, args) => {
          if (fault === "network") throw new Error("mock network failure");
          if (["403", "500"].includes(fault)) return h.response(null, Number(fault));
          if (fault === "bad-json") return { status: 200, json: async () => { throw new Error("mock JSON failure"); } };
          if (fault === "bad-shape") return h.response({ status: "ready", rows: [] });
          if (fault === "pull-failure") return rpc.endsWith("inventory") ? h.response(h.inventory([])) : h.response(null, 503);
          if (fault === "changed-high-water") return h.response(args.p_after_article_id === null
            ? h.inventory([h.readRow({ articleId: "other" })], { hasMore: true }) : h.inventory([], { highWaterCursor: "cursor:11" }));
          const page = (h.readCalls.length - 1) % 20 + 1;
          return h.response(h.inventory([h.readRow({ articleId: `page-${page}`,
            cursor: `cursor:${page}` })], { hasMore: true, highWaterCursor: "cursor:100" }));
        };
        const result = await h.read();
        return { result, before, after: await h.snapshot(), calls: h.readCalls.length, observation: await h.observation() };
      }, fault);
      expect(result.result.status).toBe("unknown");
      expect(result.observation).toEqual({ kind: "unknown" });
      expect(result.after).toEqual(result.before);
      expect(result.calls).toBe(fault === "incomplete-pages" ? 21 : ["pull-failure", "changed-high-water"].includes(fault) ? 2 : 1);
    });
  }

  for (const mismatch of ["epoch", "fingerprint", "owner", "binding", "parent-revision", "deleted", "article-content"]) {
    test(`Progress read: changed ${mismatch} cannot publish a stale response`, async ({ page }) => {
      const result = await page.evaluate(async mismatch => {
        h.enable();
        h.reply = async (rpc, args) => {
          if (rpc.endsWith("pull")) return h.response(h.pull([], { nextCursor: args.p_after_cursor }));
          if (mismatch === "epoch") return h.response(h.inventory([h.readRow({ parentReadingEpoch: "22222222-2222-4333-8444-555555555555" })]));
          if (mismatch === "fingerprint") return h.response(h.inventory([h.readRow({ contentFingerprint: `sha256:${"b".repeat(64)}` })]));
          if (mismatch === "owner") h.authEvent("authenticated", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
          if (mismatch === "binding") await h.raw("control", tx => {
            tx.objectStore("control").put({ key: "workspace-binding", ...h.owner, bindingId: "new-binding" });
          });
          if (mismatch === "parent-revision") await h.repo.recordArticleServerReadingContext(...h.args, {
            articleRevision: "revision:2", readingEpoch: h.epoch, contentFingerprint: h.fp, lifecycle: "active"
          });
          if (["deleted", "article-content"].includes(mismatch)) await h.lib.updateArticle(h.article.id,
            mismatch === "deleted" ? { deletedAt: "2026-10-22T00:00:00Z" } : { content: "Different body." });
          return h.response(h.inventory());
        };
        await h.read();
        const db = await h.repo.openDatabase();
        const records = await new Promise(resolve => {
          const tx = db.transaction("progressRemoteObservations", "readonly"), req = tx.objectStore("progressRemoteObservations").getAll();
          tx.oncomplete = () => resolve(req.result);
        });
        return { records, writes: h.readCalls.filter(c => c.rpc.endsWith("push")).length };
      }, mismatch);
      expect(result.records).toEqual([]);
      expect(result.writes).toBe(0);
    });
  }

  for (const source of ["verified", "SDK"]) test(`Progress read: ${source} owner mismatch sends zero requests`, async ({ page }) => {
    const result = await page.evaluate(async source => {
      h.enable();
      if (source === "verified") LingoFlowSupabaseAuth.getSessionContext = async () => ({ status: "ready", user: { id: "other-owner" } });
      else LingoFlowSupabaseAuth.getPublicClient = async () => ({ auth: { getSession: async () => ({
        data: { session: { user: { id: "other-owner" }, access_token: "mock-only-not-a-credential" } }
      }) } });
      const result = await h.read(); return { result, calls: h.readCalls, observation: await h.observation() };
    }, source);
    expect(result.result.status).toBe("unknown");
    expect(result.calls).toEqual([]);
    expect(result.observation.kind).toBe("unknown");
  });

  test("Progress read: same-owner reauthentication discards the old response and coalesces the new notification", async ({ page }) => {
    await page.evaluate(() => {
      h.enable(); let first = true;
      h.reply = () => {
        if (!first) return h.response(null, 503);
        first = false; h.authEvent(); return h.response(h.inventory());
      };
      h.activate();
    });
    await expect.poll(() => page.evaluate(() => LingoFlowProgressReadApp.getState().status)).toBe("unknown");
    const result = await page.evaluate(async () => ({ observation: await h.observation(), calls: h.readCalls.length }));
    expect(result.observation.kind).toBe("unknown");
    expect(result.calls).toBe(2);
  });

  test("Progress read: failed reads preserve an existing revision observation", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); await h.read(); const before = await h.snapshot();
      h.reply = () => h.response(null, 403);
      await h.read(); return { before, after: await h.snapshot() };
    });
    expect(result.after).toEqual(result.before);
  });

  test("Progress read: same-owner auth generation and feature OFF invalidate delayed responses", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.reply = () => {
        localStorage.removeItem(LingoFlowProgressReadApp.constants.DEV_FLAG);
        h.authEvent(); return h.response(h.inventory());
      };
      await h.read(); return { observation: await h.observation(), calls: h.readCalls };
    });
    expect(result.observation.kind).toBe("unknown");
    expect(result.calls).toHaveLength(1);
  });

  test("Progress read: a genuine movement during read is retained without creating an extra action", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); let moved;
      h.reply = async (rpc, args) => {
        if (rpc.endsWith("inventory")) {
          await h.movement(0.65); moved = await h.snapshot(); return h.response(h.inventory());
        }
        return h.response(h.pull([], { nextCursor: args.p_after_cursor }));
      };
      await h.read(); return { moved, after: await h.snapshot() };
    });
    expect(result.after.article).toEqual(result.moved.article);
    for (const name of ["progressDesired", "progressCloudAttempts", "articleOutbox"]) {
      expect(result.after.records[name]).toEqual(result.moved.records[name]);
    }
  });

  test("Progress read: timeout does not wait before opening the local Reader", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.reply = () => new Promise(() => {});
      const app = LingoFlowProgressReadApp.create({ timeoutMs: 15 });
      const read = app.readNow();
      const opened = await openSavedArticle(h.article.id);
      return { opened, result: await read, observation: await h.observation(), snapshot: await h.snapshot() };
    });
    expect(result.opened).toBe(true);
    expect(result.result.status).toBe("unknown");
    expect(result.observation.kind).toBe("unknown");
    expect(result.snapshot.records.progressDesired).toEqual([]);
    expect(result.snapshot.records.progressCloudAttempts).toEqual([]);
    expect(result.snapshot.records.articleOutbox).toEqual([]);
  });

  test("Progress read: strict row/envelope validation rejects malformed identities, checkpoints and cursors", async ({ page }) => {
    const result = await page.evaluate(() => {
      const api = LingoFlowProgressSyncCloudService;
      const invalid = [
        { revision: "revision:0" }, { revision: "revision:9223372036854775808" },
        { cursor: "cursor:0" }, { cursor: "cursor:11" }, { progress: "0.3" },
        { progress: -0.1 }, { paragraphIndex: null }, { paragraphIndex: 2147483648 },
        { articleId: "" }, { ownerId: "other-owner" }, { serverUpdatedAt: "not-a-date" }
      ].map(change => api.validateInventoryResult(h.inventory([h.readRow(change)]), null, null));
      invalid.push(api.validateInventoryResult(h.inventory([h.readRow(), h.readRow()]), null, null));
      invalid.push(api.validateInventoryResult(h.inventory([], { hasMore: true }), null, null));
      invalid.push(api.validatePullResult(h.pull([h.readRow()]), "cursor:10"));
      invalid.push(api.validatePullResult(h.pull([], { hasMore: true }), "cursor:10"));
      invalid.push(api.validatePullResult(h.pull([], { nextCursor: "cursor:11" }), "cursor:10"));
      return invalid;
    });
    expect(result.every(value => value === null)).toBe(true);
  });

  test("Progress create: default OFF and lifecycle events never auto-upload", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); await h.movement(0.35);
      const off = await h.createFirst();
      h.enableWrite();
      for (const name of ["focus", "online"]) window.dispatchEvent(new Event(name));
      h.activate(); await h.read();
      return { off, calls: h.pushCalls, attempts: await h.attempts() };
    });
    expect(result.off.reason).toBe("create-feature-disabled");
    expect(result.calls).toEqual([]);
    expect(result.attempts).toEqual([]);
  });

  for (const order of ["movement-first", "absence-first"]) test(`Progress create: ${order} completes the real Attempt/reservation/settlement chain`, async ({ page }) => {
    const result = await page.evaluate(async order => {
      h.enable(); h.enableWrite();
      if (order === "absence-first") await h.read();
      await h.movement(0.35);
      const before = await h.snapshot();
      const result = await h.createFirst();
      return { result, before, after: await h.snapshot(), attempts: await h.attempts(), calls: h.pushCalls,
        writes: h.serverWrites, observation: await h.observation() };
    }, order);
    expect(result.result.status).toBe("succeeded");
    expect(result.attempts).toHaveLength(1);
    expect(result.attempts[0]).toMatchObject({ status: "succeeded", request: { expectedState: "absent", expectedProgressRevision: null } });
    expect(result.attempts[0].sourceActionId).toBe(result.before.records.progressDesired[0].confirmed.fence.action.actionId);
    expect(result.after.records.progressDesired[0].confirmed).toBeNull();
    expect(result.after.article).toEqual(result.before.article);
    expect(result.after.records.articleOutbox).toEqual(result.before.records.articleOutbox);
    expect(result.observation).toMatchObject({ kind: "revision", revision: "revision:1", checkpoint: { progress: 0.35 } });
    expect(result.calls).toHaveLength(1);
    expect(result.writes).toBe(1);
  });

  test("Progress create: observed existing Progress refuses CREATE", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.movement(0.35);
      h.serverProgress = h.readRow();
      const result = await h.createFirst(); return { result, calls: h.pushCalls, attempts: await h.attempts() };
    });
    expect(result.result.reason).toBe("progress-already-exists");
    expect(result.calls).toEqual([]);
    expect(result.attempts).toEqual([]);
  });

  for (const stage of ["awaiting_postflight", "prepared"]) test(`Progress create: recover ${stage} without allocating new IDs`, async ({ page }) => {
    const result = await page.evaluate(async stage => {
      h.enable(); h.enableWrite(); await h.read(); await h.movement(0.35);
      let old;
      if (stage === "prepared") old = (await h.flow.prepareFirstCloudCreate(...h.args)).attempt;
      else {
        const c = await h.lib.getProgressContext(h.article.id, h.owner, { initialize: false });
        old = (await h.repo.prepareProgressCloudAttempt(...h.args, { scope: c.scope, fence: c.fence,
          checkpoint: h.resume.normalizeCheckpoint(c.article.reading.resume), fingerprint: h.fp,
          articleActive: true, cloudEligible: true, transitionInactive: true }, "create")).attempt;
      }
      const result = await h.createFirst(); return { result, old, attempts: await h.attempts(), calls: h.pushCalls };
    }, stage);
    expect(result.result.status).toBe("succeeded");
    expect(result.attempts).toHaveLength(1);
    expect(result.result.attemptId).toBe(result.old.attemptId);
    expect(result.calls[0].args.p_mutation.mutationId).toBe(result.old.cloudMutationId);
  });

  test("Progress create: concurrent callers share one durable create attempt", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.movement(0.35);
      const a = LingoFlowProgressCreateApp.create(), b = LingoFlowProgressCreateApp.create();
      const results = await Promise.all([a.createFirstProgress(h.article.id), b.createFirstProgress(h.article.id)]);
      return { results, calls: h.pushCalls, attempts: await h.attempts(), writes: h.serverWrites };
    });
    expect(result.results.some(item => item.status === "succeeded")).toBe(true);
    expect(result.calls).toHaveLength(1);
    expect(result.attempts).toHaveLength(1);
    expect(result.writes).toBe(1);
  });

  test("Progress create: failed fresh read cannot authorize CREATE from old absence", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.read(); await h.movement(0.35);
      h.reply = () => h.response(null, 503);
      const result = await h.createFirst(); return { result, calls: h.pushCalls, attempts: await h.attempts() };
    });
    expect(result.result.reason).toBe("trusted-progress-read-required");
    expect(result.calls).toEqual([]);
    expect(result.attempts).toEqual([]);
  });

  test("Progress create: server CAS conflict is durable and cannot overwrite existing cloud data", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.movement(0.35); const before = await h.snapshot();
      h.pushReply = args => {
        h.serverProgress = h.readRow({ progress: 0.77, revision: "revision:4" });
        return h.response(h.serverPush(args));
      };
      const result = await h.createFirst(); await h.createFirst();
      return { result, before, after: await h.snapshot(), attempts: await h.attempts(), cloud: h.serverProgress,
        calls: h.pushCalls.length, writes: h.serverWrites };
    });
    expect(result.result.status).toBe("terminal");
    expect(result.attempts[0]).toMatchObject({ status: "terminal", reason: "revision-mismatch",
      settlement: { currentRevisionHint: "revision:4", currentCursorHint: "cursor:10" } });
    expect(result.cloud.progress).toBe(0.77);
    expect(result.after.article).toEqual(result.before.article);
    expect(result.after.records.progressDesired[0].confirmed).not.toBeNull();
    expect(result.calls).toBe(1);
    expect(result.writes).toBe(0);
  });

  for (const fault of ["network", "lost-response", "timeout", "wrong-revision", "unchanged", "wrong-identity"]) {
    test(`Progress create: ${fault} retains its identity without blind retry`, async ({ page }) => {
      const result = await page.evaluate(async fault => {
        h.enable(); h.enableWrite(); await h.movement(0.35); const before = await h.snapshot();
        h.pushReply = args => {
          if (fault === "network") throw new Error("mock offline");
          if (fault === "timeout") return new Promise(() => {});
          const reply = h.serverPush(args);
          if (fault === "lost-response") throw new Error("mock lost body");
          return h.response({ ...reply,
            ...(fault === "wrong-revision" ? { revision: "revision:2" } : {}),
            ...(fault === "unchanged" ? { status: "unchanged" } : {}),
            ...(fault === "wrong-identity" ? { mutationId: crypto.randomUUID() } : {}) });
        };
        const app = LingoFlowProgressCreateApp.create({ deadlineMs: fault === "timeout" ? 20 : 10000 });
        const first = await app.createFirstProgress(h.article.id);
        const retry = await h.createFirst();
        return { first, retry, before, after: await h.snapshot(), attempts: await h.attempts(), calls: h.pushCalls.length };
      }, fault);
      expect(result.first.status).toBe(fault === "wrong-identity" ? "settlement_attention" : "unknown");
      expect(result.retry.status).toBe("unknown");
      expect(result.first.attemptId).toBe(result.retry.attemptId);
      expect(result.attempts).toHaveLength(1);
      expect(result.calls).toBe(1);
      expect(result.after.article).toEqual(result.before.article);
    });
  }

  test("Progress create: explicit original-ID replay is idempotent and preserves newer local movement", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.movement(0.35);
      h.pushReply = args => { h.serverPush(args); throw new Error("mock response lost after commit"); };
      const first = await h.createFirst();
      await h.movement(0.6); const local = await h.snapshot();
      h.pushReply = args => h.response(h.serverPush(args));
      const retried = await LingoFlowProgressCreateApp.retryFirstProgress(h.article.id, first.attemptId);
      return { first, retried, local, after: await h.snapshot(), attempts: await h.attempts(), calls: h.pushCalls, writes: h.serverWrites };
    });
    expect(result.first.status).toBe("unknown");
    expect(result.retried.status).toBe("succeeded");
    expect(result.calls[1].body).toBe(result.calls[0].body);
    expect(result.writes).toBe(1);
    expect(result.attempts).toHaveLength(1);
    expect(result.after.article).toEqual(result.local.article);
    expect(result.after.records.progressDesired).toEqual(result.local.records.progressDesired);
    expect(result.after.records.progressDesired[0].confirmed.checkpoint.progress).toBe(0.6);
  });

  test("Progress create: reload retains UNKNOWN and replay uses the persisted immutable request", async ({ page }) => {
    const initial = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.movement(0.35);
      h.pushReply = args => { h.serverPush(args); throw new Error("mock response lost"); };
      const result = await h.createFirst();
      return { fixture: { owner: h.owner, articleId: h.article.id }, result,
        body: h.pushCalls[0].body, receipt: h.receipts.values().next().value.result };
    });
    await page.reload(); await installHarness(page, initial.fixture);
    const result = await page.evaluate(async initial => {
      window.LingoFlowArticleSyncApp = { getState: () => ({ status: "active" }),
        getResolutionContext: () => ({ status: "ready", owner: h.owner }), isResolutionContextCurrent: () => true };
      const bodies = [];
      window.fetch = async (_url, init) => { bodies.push(init.body); return h.response(initial.receipt); };
      const stillUnknown = await LingoFlowProgressCreateApp.createFirstProgress(h.article.id);
      const result = await LingoFlowProgressCreateApp.retryFirstProgress(h.article.id, initial.result.attemptId);
      return { stillUnknown, result, bodies, attempts: await h.repo.listProgressCloudAttempts(...h.args) };
    }, initial);
    expect(result.stillUnknown.status).toBe("unknown");
    expect(result.stillUnknown.attemptId).toBe(initial.result.attemptId);
    expect(result.result.status).toBe("succeeded");
    expect(result.bodies).toEqual([initial.body]);
    expect(result.attempts.attempts).toHaveLength(1);
  });

  for (const mismatch of ["owner", "binding", "parent-epoch", "parent-fingerprint", "deleted", "body", "write-flag"]) {
    test(`Progress create: ${mismatch} change during Auth await prevents HTTP`, async ({ page }) => {
      const result = await page.evaluate(async mismatch => {
        h.enable(); h.enableWrite(); await h.movement(0.35);
        h.authState.verifiedHook = async () => {
          if (h.authState.calls !== 3) return; // inventory + pull first; dispatch Auth is third.
          if (mismatch === "owner") h.authEvent("authenticated", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
          if (mismatch === "binding") await h.raw("control", tx => tx.objectStore("control").put({
            key: "workspace-binding", ...h.owner, bindingId: "replacement-binding" }));
          if (["parent-epoch", "parent-fingerprint"].includes(mismatch)) await h.repo.recordArticleServerReadingContext(...h.args, {
            articleRevision: "revision:2", readingEpoch: mismatch === "parent-epoch" ? "22222222-2222-4333-8444-555555555555" : h.epoch,
            contentFingerprint: mismatch === "parent-fingerprint" ? `sha256:${"a".repeat(64)}` : h.fp, lifecycle: "active"
          });
          if (["deleted", "body"].includes(mismatch)) await h.lib.updateArticle(h.article.id,
            mismatch === "deleted" ? { deletedAt: "2026-10-22T00:00:00Z" } : { content: "Changed Article body." });
          if (mismatch === "write-flag") localStorage.removeItem(LingoFlowProgressCreateApp.constants.WRITE_FLAG);
        };
        const result = await h.createFirst(); return { result, calls: h.pushCalls };
      }, mismatch);
      expect(result.calls).toEqual([]);
      expect(result.result.status).not.toBe("succeeded");
    });
  }

  for (const configuration of ["missing", "empty", "whitespace", "padded", "wrong-id", "json-list", "multiple-ids", "unavailable"]) {
    test(`Progress auto: write scope ${configuration} rejects enqueue without affecting local movement`, async ({ page }) => {
      const result = await page.evaluate(async configuration => {
        h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
        const key = LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY;
        const values = { empty: "", whitespace: " \n", padded: ` ${h.article.id} `,
          "wrong-id": "article:other", "json-list": JSON.stringify([h.article.id]),
          "multiple-ids": `${h.article.id},article:other` };
        if (configuration === "missing") localStorage.removeItem(key);
        else if (configuration !== "unavailable") localStorage.setItem(key, values[configuration]);
        const original = Storage.prototype.getItem;
        if (configuration === "unavailable") Storage.prototype.getItem = function(name) {
          if (name === key) throw new DOMException("mock unavailable", "SecurityError");
          return original.call(this, name);
        };
        try {
          const movement = await h.movement(0.35);
          return { movement: movement.status, state: h.auto.getState(h.article.id),
            article: await h.lib.getArticle(h.article.id), calls: h.pushCalls, attempts: await h.attempts() };
        } finally { Storage.prototype.getItem = original; }
      }, configuration);
      expect(result.movement).toBe("confirmed");
      expect(result.article.reading.resume.progress).toBe(0.35);
      expect(result.state.status).toBe("inactive"); expect(result.calls).toEqual([]); expect(result.attempts).toEqual([]);
    });
  }

  for (const revoke of ["remove", "replace"]) test(`Progress auto: write scope ${revoke} blocks an already queued Article before sending`, async ({ page }) => {
    const queued = await page.evaluate(async revoke => {
      const other = await h.lib.createArticle({ content: "Another local Article." });
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto({ debounceMs: 150 });
      await h.movement(0.2);
      const queued = h.auto.getState(h.article.id).queued;
      const key = LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY;
      if (revoke === "remove") localStorage.removeItem(key); else localStorage.setItem(key, other.id);
      return queued;
    }, revoke);
    expect(queued).toBe(true);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    expect(await page.evaluate(() => h.attempts())).toEqual([]);
  });

  test("Progress auto: write scope keeps other Articles local while target CREATE and UPDATE succeed", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      h.other = await h.lib.createArticle({ title: "Other local Article", content: "Unrelated local reading." });
      const fp = await h.resume.fingerprintContent(h.other.content);
      h.otherMovement = progress => h.flow.writeRealMovement(h.other.id,
        h.resume.createCheckpoint({ progress, paragraphIndex: 0 }, fp));
      await h.otherMovement(0.2);
    });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    expect(await page.evaluate(() => h.auto.getState(h.other.id).status)).toBe("inactive");
    await page.evaluate(() => h.movement(0.2));
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("succeeded");
    await page.evaluate(async () => { await h.otherMovement(0.6); await h.movement(0.35); });
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(2);
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, target: h.article.id,
      other: await h.lib.getArticle(h.other.id), state: h.auto.getState(h.other.id),
      desired: await h.repo.getProgressDesired(h.owner.ownerId, h.owner.bindingId, h.other.id) }));
    expect(result.calls.map(call => call.args.p_mutation.expectedState)).toEqual(["absent", "revision"]);
    expect(result.calls.every(call => call.args.p_mutation.articleId === result.target)).toBe(true);
    expect(result.other.reading.resume.progress).toBe(0.6);
    expect(result.desired.record.confirmed.checkpoint.progress).toBe(0.6);
    expect(result.state.status).toBe("inactive");
  });

  test("Progress create: write scope also blocks explicit CREATE, upload and original-ID replay", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); await h.read(); await h.movement(0.2);
      const attempt = (await h.flow.prepareFirstCloudCreate(...h.args)).attempt;
      await h.flow.reserveCloudAttemptForDispatch(...h.args, attempt.attemptId);
      h.enableAuto();
      localStorage.setItem(LingoFlowProgressSyncCloudService.constants.WRITE_ARTICLE_KEY, "article:other");
      const before = await h.snapshot();
      const results = await Promise.all([
        h.createFirst(), LingoFlowProgressCreateApp.create().createFirstProgress(h.article.id),
        LingoFlowProgressCreateApp.create().uploadProgress(h.article.id),
        LingoFlowProgressCreateApp.create().retryFirstProgress(h.article.id, attempt.attemptId)
      ]);
      let directCalls = 0;
      const service = LingoFlowProgressSyncCloudService.create({ fetchImpl: () => { directCalls++; } });
      const direct = await service.dispatch(...h.args, attempt.attemptId, () => true, new AbortController().signal);
      return { results, direct, directCalls, before, after: await h.snapshot(), calls: h.pushCalls };
    });
    expect(result.results.every(value => value.reason === "article-write-not-allowed")).toBe(true);
    expect(result.direct.reason).toBe("article-write-not-allowed"); expect(result.directCalls).toBe(0);
    expect(result.calls).toEqual([]); expect(result.after).toEqual(result.before);
  });

  test("Progress auto: all upload flags default OFF and non-test owner remains local", async ({ page }) => {
    await page.evaluate(async () => { h.startAuto(); await h.movement(0.2); });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => h.pushCalls.length)).toBe(0);
    await page.evaluate(async () => { h.enable(); h.enableAuto(); await h.movement(0.35); });
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("not-ready");
    expect(await page.evaluate(() => h.pushCalls.length)).toBe(0); // CREATE flag is independently OFF.
    await page.evaluate(async () => {
      h.enableWrite(); h.authEvent("authenticated", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
      window.dispatchEvent(new CustomEvent(LingoFlowProgressUploadApp.constants.MOVEMENT_EVENT, { detail: {
        ...h.owner, articleId: h.article.id, localSeq: 9, actionId: "mock-action" } }));
    });
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => h.pushCalls.length)).toBe(0);
  });

  test("Progress auto: debounce keeps latest forward or backward movement and CREATE then UPDATE", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto({ debounceMs: 150 });
      for (const value of [0.2, 0.35, 0.6, 0.3]) await h.movement(value);
    });
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(1);
    let saved = await page.evaluate(async () => ({ calls: h.pushCalls, row: await h.lib.getArticle(h.article.id),
      desired: await h.repo.getProgressDesired(...h.args) }));
    expect(saved.calls[0].args.p_mutation).toMatchObject({ progress: 0.3, expectedState: "absent" });
    expect(saved.row.reading.resume.progress).toBe(0.3);
    expect(saved.desired.record.confirmed).toBeNull();
    await page.evaluate(() => h.movement(0.15));
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(2);
    saved = await page.evaluate(async () => ({ calls: h.pushCalls, row: await h.lib.getArticle(h.article.id),
      attempts: await h.attempts(), state: await h.snapshot() }));
    expect(saved.calls[1].args.p_mutation).toMatchObject({ progress: 0.15, expectedState: "revision", expectedProgressRevision: "revision:1" });
    expect(saved.attempts.map(item => item.status)).toEqual(["succeeded", "succeeded"]);
    expect(saved.row.reading.resume.progress).toBe(0.15);
    expect(saved.row.reading.progress).toBe(0);
    expect(saved.state.records.articleOutbox).toEqual([]);
  });

  test("Progress auto: movement before first read anchors only to compatible existing cloud revision", async ({ page }) => {
    await page.evaluate(async () => {
      h.serverProgress = h.readRow({ revision: "revision:4" });
      h.enable(); h.enableAuto(); h.startAuto(); // No CREATE flag needed for UPDATE.
      await h.movement(0.35);
    });
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(1);
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, attempts: await h.attempts(),
      observation: await h.observation() }));
    expect(result.calls[0].args.p_mutation).toMatchObject({ expectedState: "revision", expectedProgressRevision: "revision:4", progress: 0.35 });
    expect(result.attempts[0].status).toBe("succeeded");
    expect(result.observation.revision).toBe("revision:5");
  });

  for (const initial of ["create", "update"]) for (const latest of [0.35, 0.1]) test(`Progress auto: ${initial} in flight preserves latest ${latest} and follows own acknowledgement`, async ({ page }) => {
    await page.evaluate(async initial => {
      if (initial === "update") h.serverProgress = h.readRow({ revision: "revision:4" });
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      h.pushReply = args => {
        const response = h.response(h.serverPush(args));
        return new Promise(resolve => { h.releasePush = () => resolve(response); });
      };
      await h.movement(0.2);
    }, initial);
    await expect.poll(() => page.evaluate(() => h.pushCalls.length)).toBe(1);
    await page.evaluate(async latest => {
      await h.movement(0.35);
      if (latest !== 0.35) await h.movement(latest);
      h.pushReply = args => h.response(h.serverPush(args));
      h.releasePush();
    }, latest);
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(2);
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("succeeded");
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, state: await h.snapshot(), attempts: await h.attempts() }));
    expect(result.calls.map(item => item.args.p_mutation.progress)).toEqual([0.2, latest]);
    expect(result.calls[1].args.p_mutation.expectedProgressRevision).toBe(initial === "create" ? "revision:1" : "revision:5");
    expect(result.state.article.reading.resume.progress).toBe(latest);
    expect(result.state.records.progressDesired[0].confirmed).toBeNull();
    expect(result.attempts.every(item => item.status === "succeeded")).toBe(true);
  });

  for (const fault of ["network", "timeout", "lost-response", "CAS"]) test(`Progress auto: ${fault} pauses original attempt even after new movements and lifecycle events`, async ({ page }) => {
    await page.evaluate(async fault => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto({ deadlineMs: 100 });
      h.pushReply = args => {
        if (fault === "timeout") return new Promise(() => {});
        if (fault === "network") throw new Error("mock offline");
        if (fault === "lost-response") { h.serverPush(args); throw new Error("mock lost response"); }
        h.serverProgress = h.readRow({ progress: 0.8, revision: "revision:4" });
        return h.response(h.serverPush(args));
      };
      await h.movement(0.2);
    }, fault);
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe(fault === "CAS" ? "terminal" : "unknown");
    const original = await page.evaluate(() => h.attempts());
    await page.evaluate(async () => {
      await h.movement(0.35);
      for (const name of ["focus", "online"]) window.dispatchEvent(new Event(name));
      h.activate();
    });
    await page.waitForTimeout(180);
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, attempts: await h.attempts(), state: await h.snapshot() }));
    expect(result.calls).toHaveLength(1);
    expect(result.attempts).toEqual(original);
    expect(result.state.article.reading.resume.progress).toBe(0.35);
    expect(result.state.records.progressDesired[0].confirmed.checkpoint.progress).toBe(0.35);
    if (fault === "CAS") expect(result.attempts[0].settlement.currentRevisionHint).toBe("revision:4");
  });

  test("Progress auto: remote advance is NOT silently rebased onto a newer revision", async ({ page }) => {
    await page.evaluate(async () => {
      h.serverProgress = h.readRow({ revision: "revision:4" });
      h.enable(); await h.read();
      h.enableAuto(); h.startAuto({ debounceMs: 150 }); await h.movement(0.35);
      h.serverProgress = h.readRow({ revision: "revision:5", cursor: "cursor:11", progress: 0.8 });
    });
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("not-ready");
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, attempts: await h.attempts(), cloud: h.serverProgress }));
    expect(result.calls).toEqual([]);
    expect(result.attempts).toEqual([]);
    expect(result.cloud.progress).toBe(0.8);
  });

  for (const mismatch of ["owner", "binding", "parent-epoch", "parent-fingerprint", "deleted", "body", "conflict"]) {
    test(`Progress auto: ${mismatch} during UPDATE Auth await makes zero uploads`, async ({ page }) => {
      await page.evaluate(async mismatch => {
        h.serverProgress = h.readRow({ revision: "revision:4" });
        h.enable(); h.enableAuto(); h.startAuto();
        h.authState.verifiedHook = async () => {
          if (h.authState.calls !== 3) return;
          if (mismatch === "owner") h.authEvent("authenticated", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
          if (mismatch === "binding") await h.raw("control", tx => tx.objectStore("control").put({
            key: "workspace-binding", ...h.owner, bindingId: "replacement-binding" }));
          if (mismatch.startsWith("parent-")) await h.repo.recordArticleServerReadingContext(...h.args, {
            articleRevision: "revision:2", readingEpoch: mismatch === "parent-epoch" ? "22222222-2222-4333-8444-555555555555" : h.epoch,
            contentFingerprint: mismatch === "parent-fingerprint" ? `sha256:${"a".repeat(64)}` : h.fp, lifecycle: "active" });
          if (["deleted", "body"].includes(mismatch)) await h.lib.updateArticle(h.article.id,
            mismatch === "deleted" ? { deletedAt: "2026-10-22T00:00:00Z" } : { content: "Changed body." });
          if (mismatch === "conflict") await h.repo.captureArticleRuntimeIssue({ ...h.owner,
            articleId: h.article.id, reason: "revision-conflict", remoteCursor: "cursor:1",
            remoteRevision: "revision:1", localProjection: null, remoteProjection: null });
        };
        await h.movement(0.35);
      }, mismatch);
      await expect.poll(() => page.evaluate(() => h.authState.calls)).toBeGreaterThanOrEqual(3);
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    });
  }

  test("Progress auto: failed read is UNKNOWN and local reading still persists", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      h.reply = () => h.response(null, 503);
      await h.movement(0.35);
    });
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("not-ready");
    const result = await page.evaluate(async () => ({ state: await h.snapshot(), calls: h.pushCalls, attempts: await h.attempts() }));
    expect(result.calls).toEqual([]); expect(result.attempts).toEqual([]);
    expect(result.state.article.reading.resume.progress).toBe(0.35);
  });

  for (const status of ["prepared", "awaiting_postflight"]) test(`Progress auto: newer real movement coalesces an unsent ${status} proposal`, async ({ page }) => {
    await page.evaluate(async status => {
      h.enable(); h.enableWrite(); await h.read(); await h.movement(0.2);
      const prepared = await h.flow.prepareFirstCloudCreate(...h.args);
      if (status === "awaiting_postflight") await h.alter(prepared.attempt, item => { item.status = status; });
      h.enableAuto(); h.startAuto(); await h.movement(0.35);
    }, status);
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(1);
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, attempts: await h.attempts() }));
    expect(result.calls).toHaveLength(1);
    expect(result.calls[0].args.p_mutation.progress).toBe(0.35);
    expect(result.attempts.map(item => item.status).sort()).toEqual([status === "prepared" ? "superseded" : "blocked_before_dispatch", "succeeded"].sort());
  });

  test("Progress auto: incompatible existing Progress epoch cannot authorize UPDATE", async ({ page }) => {
    await page.evaluate(async () => {
      h.serverProgress = h.readRow({ parentReadingEpoch: "22222222-2222-4333-8444-555555555555" });
      await h.repo.recordProgressRemoteObservation(...h.args, { kind: "revision", revision: h.serverProgress.revision,
        cursor: h.serverProgress.cursor, parentReadingEpoch: h.serverProgress.parentReadingEpoch,
        contentFingerprint: h.fp, checkpoint: { progress: 0.2, paragraphIndex: 2 } });
      h.enable(); h.enableAuto(); h.startAuto(); await h.movement(0.35);
    });
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("not-ready");
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    expect(await page.evaluate(() => h.attempts())).toEqual([]);
  });

  test("Progress auto: a new saved movement drains after a known pre-send local race, not an UNKNOWN retry", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      const app = LingoFlowProgressCreateApp;
      let first = true;
      window.LingoFlowProgressCreateApp = { ...app, create: options => {
        if (!first) return app.create(options);
        first = false;
        return { uploadProgress: async () => {
          // Scheduler-level simulation of the existing pre-send fence race;
          // no request/attempt has been reserved by this first call.
          await h.movement(0.35);
          return { status: "not-ready", reason: "local-postflight-changed" };
        } };
      } };
      await h.movement(0.2);
    });
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(1);
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, attempts: await h.attempts() }));
    expect(result.calls).toHaveLength(1);
    expect(result.calls[0].args.p_mutation.progress).toBe(0.35);
    expect(result.attempts).toHaveLength(1);
  });

  for (const field of ["parentReadingEpoch", "contentFingerprint"]) test(`Progress auto: fresh scan skipping incompatible ${field} cannot reuse stale absence`, async ({ page }) => {
    await page.evaluate(async field => {
      h.enable(); await h.read(); // Genuine OLD absence, not permission to ignore a new incompatible row.
      h.serverProgress = h.readRow({ [field]: field === "parentReadingEpoch"
        ? "22222222-2222-4333-8444-555555555555" : `sha256:${"f".repeat(64)}` });
      h.enableWrite(); h.enableAuto(); h.startAuto(); await h.movement(0.35);
    }, field);
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("not-ready");
    const result = await page.evaluate(async () => ({ calls: h.pushCalls, attempts: await h.attempts(),
      state: h.auto.getState(h.article.id), read: LingoFlowProgressReadApp.getState(), observation: await h.observation() }));
    expect(result.state.result.reason).toBe("trusted-progress-read-required");
    expect(result.read.verifiedArticleIds).not.toContain(await page.evaluate(() => h.article.id));
    expect(result.observation.kind).toBe("absent"); // Preserved history, not freshly verified.
    expect(result.calls).toEqual([]); expect(result.attempts).toEqual([]);
  });

  test("Progress auto: LibraryDB write failure keeps provenance but emits no saved notification", async ({ page }) => {
    const result = await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      const events = [];
      window.addEventListener(LingoFlowProgressUploadApp.constants.MOVEMENT_EVENT, event => events.push(event.detail.localSeq));
      const original = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(...args) {
        if (this.name === "articles") throw new DOMException("mock quota", "QuotaExceededError");
        return original.apply(this, args);
      };
      try { return { result: await h.movement(0.35), events }; }
      finally { IDBObjectStore.prototype.put = original; }
    });
    expect(result.result.status).toBe("retryable");
    expect(result.events).toEqual([]);
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  test("Progress auto: normal Reader restore/open does not upload, real scroll does", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      await openSavedArticle(h.article.id);
    });
    await expect(page.locator("#readerLayout")).toHaveClass(/show/);
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    const delta = await page.evaluate(() => {
      const metrics = getArticleReadingMetrics();
      return metrics.startY + metrics.scrollRange * 0.35 - scrollY;
    });
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, delta);
    await expect.poll(() => page.evaluate(() => h.serverWrites), { timeout: 5000 }).toBe(1);
    await page.reload();
    expect(await page.evaluate(() => localStorage.getItem(LingoFlowProgressCreateApp.constants.AUTO_FLAG))).toBe("1");
    // Reload never scans or drains existing desired. Product scheduler has no
    // load/focus/online drain; only a new committed movement can start it.
    expect(await page.evaluate(() => LingoFlowProgressUploadApp.getState("unused").status)).toBe("inactive");
  });

  test("Progress auto: import/restore/no movement and failed local save never enqueue", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); h.enableWrite(); h.enableAuto(); h.startAuto();
      await h.lib.updateArticleReading(h.article.id, { resume: h.resume.createCheckpoint({ progress: 0.2, paragraphIndex: 2 }, h.fp) });
      await h.flow.reconcile();
      await openSavedArticle(h.article.id);
    });
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
    // A rejected local movement must not be mistaken for a saved notification.
    const failed = await page.evaluate(async () => {
      const result = await h.flow.writeRealMovement(h.article.id,
        h.resume.createCheckpoint({ progress: 0.4, paragraphIndex: 4 }, `sha256:${"f".repeat(64)}`));
      return result.status;
    });
    expect(failed).toBe("content-or-lifecycle-changed");
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  test("Progress restore: default OFF leaves local state and Reader unchanged", async ({ page }) => {
    const result = await page.evaluate(async () => {
      const before = await h.snapshot(); const restored = await h.restore();
      return { before, after: await h.snapshot(), restored, calls: h.readCalls };
    });
    expect(result.restored.reason).toBe("restore-feature-disabled");
    expect(result.after).toEqual(result.before); expect(result.calls).toEqual([]);
  });

  test("Progress restore: pristine device restores paragraph 4 without desired/attempt/Article echo or furthest/lastReadAt changes", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation(); const before = await h.snapshot();
      const restored = await h.restore(); const after = await h.snapshot();
      const again = await h.restore();
      return { before, after, restored, again, afterAgain: await h.snapshot(), calls: h.pushCalls };
    });
    expect(result.restored.status).toBe("restored"); expect(result.again.status).toBe("unchanged");
    expect(result.after.article.reading.resume).toMatchObject({ progress: 0.2, paragraphIndex: 4 });
    expect(result.after.records).toEqual(result.before.records);
    expect(result.afterAgain).toEqual(result.after);
    expect(result.after.article.lastReadAt).toBe(result.before.article.lastReadAt);
    const { resume, ...reading } = result.after.article.reading;
    expect(reading).toEqual(result.before.article.reading); expect(result.calls).toEqual([]);
  });

  for (const kind of ["movement", "import", "legacy", "malformed", "UNKNOWN", "conflict"]) {
    test(`Progress restore: ${kind} local position is never overwritten`, async ({ page }) => {
      const result = await page.evaluate(async kind => {
        await h.seedObservation();
        if (["movement", "UNKNOWN", "conflict"].includes(kind)) await h.movement(0.6);
        if (kind === "UNKNOWN") {
          const attempt = (await h.flow.prepareCloudAttempt(...h.args)).attempt;
          await h.flow.reserveCloudAttemptForDispatch(...h.args, attempt.attemptId);
          await h.raw("progressDesired", tx => { const store = tx.objectStore("progressDesired"), r = store.get(h.args);
            r.onsuccess = () => store.put({ ...r.result, confirmed: null }); });
        }
        if (kind === "import") await h.lib.updateArticleReading(h.article.id, { resume: h.resume.createCheckpoint({ progress: 0.6, paragraphIndex: 6 }, h.fp) });
        if (kind === "legacy") await h.lib.updateArticleReading(h.article.id, { progress: 0.8, paragraphIndex: 8, updatedAt: "2026-10-22T00:00:00Z" });
        if (kind === "malformed") {
          const db = await h.lib.openDatabase();
          await new Promise(resolve => { const tx = db.transaction("articles", "readwrite"), store = tx.objectStore("articles"), r = store.get(h.article.id);
            r.onsuccess = () => store.put({ ...r.result, reading: { ...r.result.reading, resume: { invalid: true } } }); tx.oncomplete = resolve; });
        }
        if (kind === "conflict") await h.repo.captureArticleRuntimeIssue({ ...h.owner, articleId: h.article.id,
          reason: "revision-conflict", remoteCursor: "cursor:1", remoteRevision: "revision:1", localProjection: null, remoteProjection: null });
        const before = await h.snapshot(); const restored = await h.restore();
        return { before, restored, after: await h.snapshot(), calls: h.pushCalls };
      }, kind);
      expect(result.restored.status).toBe("skipped"); expect(result.after).toEqual(result.before);
      expect(result.calls).toEqual([]);
    });
  }

  for (const mismatch of ["owner", "binding", "generation", "epoch", "fingerprint", "deleted", "reader-movement"]) {
    test(`Progress restore: ${mismatch} during restore preparation fails closed`, async ({ page }) => {
      const result = await page.evaluate(async mismatch => {
        await h.seedObservation();
        const controller = new AbortController();
        const lib = h.lib;
        window.LingoFlowArticleLibrary = { ...lib, getProgressContext: async (...args) => {
          const local = await lib.getProgressContext(...args);
          if (mismatch === "owner") h.authEvent("authenticated", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
          if (mismatch === "generation") h.authEvent();
          if (mismatch === "binding") await h.raw("control", tx => tx.objectStore("control").put({ key: "workspace-binding", ...h.owner, bindingId: "new-binding" }));
          if (["epoch", "fingerprint"].includes(mismatch)) await h.repo.recordArticleServerReadingContext(...h.args, {
            articleRevision: "revision:2", readingEpoch: mismatch === "epoch" ? "22222222-2222-4333-8444-555555555555" : h.epoch,
            contentFingerprint: mismatch === "fingerprint" ? `sha256:${"f".repeat(64)}` : h.fp, lifecycle: "active" });
          if (mismatch === "deleted") await lib.updateArticle(h.article.id, { deletedAt: "2026-10-22T00:00:00Z" });
          if (mismatch === "reader-movement") controller.abort();
          return local;
        } };
        const restored = await h.restore({ isCurrent: () => true, signal: controller.signal });
        return { restored, article: await lib.getArticle(h.article.id), calls: h.pushCalls };
      }, mismatch);
      expect(result.restored.status).toBe("skipped");
      expect(result.article.reading).not.toHaveProperty("resume"); expect(result.calls).toEqual([]);
    });
  }

  test("Progress restore: writer-first SyncDB pending blocks restore; barrier-first queues writer until guarded Resume commit", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation();
      const local = await h.lib.getProgressContext(h.article.id, h.owner);
      const movement = () => h.repo.prepareProgressMovement({ ...h.owner, articleId: h.article.id,
        target: h.resume.createCheckpoint({ progress: 0.6, paragraphIndex: 6 }, h.fp),
        beforeResume: null, scope: local.scope, articleFence: local.fence });
      await movement(); const blocked = await h.restore();
      await h.raw("progressDesired", tx => tx.objectStore("progressDesired").delete(h.args));
      const order = []; let writer;
      window.LingoFlowArticleLibrary = { ...h.lib, commitReadingResumeIfCurrent: async input => {
        writer = movement().then(value => { order.push("writer-committed"); return value; });
        const applied = await h.lib.commitReadingResumeIfCurrent(input);
        order.push("resume-committed"); return applied;
      } };
      const restored = await h.restore(); await writer;
      return { blocked, restored, order, state: await h.snapshot() };
    });
    expect(result.blocked.status).toBe("skipped"); expect(result.restored.status).toBe("restored");
    expect(result.order).toEqual(["resume-committed", "writer-committed"]);
    expect(result.state.records.progressDesired[0].pending.target.progress).toBe(0.6);
  });

  test("Progress restore: LibraryDB writer-first CAS retains newer local Resume", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation();
      window.LingoFlowArticleLibrary = { ...h.lib, commitReadingResumeIfCurrent: async input => {
        await h.lib.updateArticleReading(h.article.id, { resume: h.resume.createCheckpoint({ progress: 0.6, paragraphIndex: 6 }, h.fp) });
        return h.lib.commitReadingResumeIfCurrent(input);
      } };
      const restored = await h.restore(); return { restored, article: await h.lib.getArticle(h.article.id) };
    });
    expect(result.restored.status).toBe("skipped"); expect(result.article.reading.resume.progress).toBe(0.6);
  });

  test("Progress restore: timeout cancels queued CAS and never writes after Reader may start", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation(); let pending;
      window.LingoFlowArticleLibrary = { ...h.lib, commitReadingResumeIfCurrent: input => new Promise(resolve => {
        pending = async () => resolve(await h.lib.commitReadingResumeIfCurrent(input));
      }) };
      const restored = await LingoFlowProgressRestoreApp.create({ timeoutMs: 30 }).restoreForOpen(h.article.id, { isCurrent: () => true });
      await pending();
      return { restored, article: await h.lib.getArticle(h.article.id) };
    });
    expect(result.restored.reason).toBe("local-restore-timeout"); expect(result.article.reading).not.toHaveProperty("resume");
  });

  test("Progress restore: a lost SyncDB barrier aborts restoration before LibraryDB writes", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation();
      const transaction = IDBDatabase.prototype.transaction;
      let barrier;
      IDBDatabase.prototype.transaction = function(stores, mode, ...args) {
        const tx = transaction.call(this, stores, mode, ...args);
        if (this.name === "LingoFlowSyncDB" && mode === "readonly" && Array.isArray(stores) && stores.includes("progressCloudAttempts")) barrier = tx;
        return tx;
      };
      window.LingoFlowArticleLibrary = { ...h.lib, commitReadingResumeIfCurrent: async input => {
        barrier.abort(); await Promise.resolve();
        return h.lib.commitReadingResumeIfCurrent(input);
      } };
      try { const restored = await h.restore(); return { restored, article: await h.lib.getArticle(h.article.id) }; }
      finally { IDBDatabase.prototype.transaction = transaction; }
    });
    expect(result.restored.status).toBe("skipped"); expect(result.article.reading).not.toHaveProperty("resume");
  });

  for (const cause of ["Auth", "reader movement"]) test(`Progress restore: ${cause} after a Resume put is queued rolls back both Resume and origin proof`, async ({ page }) => {
    const result = await page.evaluate(async cause => {
      await h.seedObservation();
      const put = IDBObjectStore.prototype.put;
      const controller = new AbortController();
      let invalidated = false;
      IDBObjectStore.prototype.put = function(...args) {
        const request = put.apply(this, args);
        if (this.name === "articles" && args[0]?.reading?.resume && !invalidated) {
          invalidated = true;
          if (cause === "Auth") h.authEvent(); else controller.abort();
        }
        return request;
      };
      try {
        const restored = await h.restore({ isCurrent: () => true, signal: controller.signal });
        const local = await h.lib.getProgressContext(h.article.id, h.owner, { includeCloudRestore: true });
        return { restored, local };
      } finally { IDBObjectStore.prototype.put = put; }
    }, cause);
    expect(result.restored.status).toBe("skipped");
    expect(result.local.article.reading).not.toHaveProperty("resume"); expect(result.local.cloudRestore).toBeNull();
  });

  test("Progress restore: cloud provenance supports future updates but imported Resume invalidates it", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation(); const first = await h.restore();
      h.serverProgress = h.readRow({ revision: "revision:2", cursor: "cursor:11", progress: 0.5, paragraphIndex: 5 }); await h.read();
      const next = await h.restore(); const after = await h.lib.getArticle(h.article.id);
      await h.lib.updateArticleReading(h.article.id, { resume: h.resume.createCheckpoint({ progress: 0.6, paragraphIndex: 6 }, h.fp) });
      const blocked = await h.restore(); return { first, next, after, blocked, final: await h.lib.getArticle(h.article.id) };
    });
    expect(result.first.status).toBe("restored"); expect(result.next.status).toBe("restored");
    expect(result.after.reading.resume.progress).toBe(0.5); expect(result.blocked.status).toBe("skipped");
    expect(result.final.reading.resume.progress).toBe(0.6);
  });

  test("Progress restore: own acknowledged local movement can accept a newer cloud position", async ({ page }) => {
    await page.evaluate(async () => {
      await h.seedObservation(); h.enableAuto(); h.startAuto(); await h.movement(0.3);
    });
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("succeeded");
    const result = await page.evaluate(async () => {
      localStorage.removeItem(LingoFlowProgressCreateApp.constants.AUTO_FLAG);
      h.serverProgress = h.readRow({ revision: "revision:3", cursor: "cursor:12", progress: 0.5, paragraphIndex: 5 }); await h.read();
      const before = await h.snapshot(); const restored = await h.restore(); return { restored, before, after: await h.snapshot() };
    });
    expect(result.restored.status).toBe("restored"); expect(result.after.article.reading.resume.progress).toBe(0.5);
    expect(result.after.records).toEqual(result.before.records);
  });

  test("Progress restore: Reader opens at cached paragraph 4; only later real reading schedules UPDATE", async ({ page }) => {
    await page.evaluate(async () => {
      await h.seedObservation(); h.enableAuto(); h.startAuto(); await openSavedArticle(h.article.id);
    });
    await expect(page.locator("#readerLayout")).toHaveClass(/show/);
    await page.waitForTimeout(350);
    const opened = await page.evaluate(async () => ({ article: await h.lib.getArticle(h.article.id),
      baseline: readingProgressSession.resumeBaseline, calls: h.pushCalls, state: await h.snapshot(),
      paragraph: getParagraphIndexAtReadingAnchor(document.getElementById("article"), getArticleReadingMetrics().anchorOffset) }));
    expect(opened.article.reading.resume.paragraphIndex).toBe(4); expect(opened.paragraph).toBe(4);
    expect(opened.baseline.paragraphIndex).toBe(4); expect(opened.calls).toEqual([]);
    expect(opened.state.records.progressDesired).toEqual([]); expect(opened.state.records.progressCloudAttempts).toEqual([]);
    const delta = await page.evaluate(() => { const metrics = getArticleReadingMetrics();
      return metrics.startY + metrics.scrollRange * 0.55 - scrollY; });
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, delta);
    await expect.poll(() => page.evaluate(() => h.serverWrites), { timeout: 5000 }).toBe(1);
    expect(await page.evaluate(() => h.pushCalls[0].args.p_mutation.expectedState)).toBe("revision");
  });

  test("Progress restore: UI open, passive scrolls, display panel and return navigation create zero upload echo", async ({ page }) => {
    await page.evaluate(async () => {
      await h.seedObservation(); h.enableWrite(); h.enableAuto(); h.startAuto();
      h.readerFacts = async () => {
        const local = await h.lib.getProgressContext(h.article.id, h.owner, { initialize: false, includeCloudRestore: true });
        return { reading: local.article.reading, fence: local.fence, proof: local.cloudRestore,
          desired: (await h.repo.getProgressDesired(...h.args)).record, attempts: await h.attempts() };
      };
    });
    const articleId = await page.evaluate(() => h.article.id);
    await page.locator("#myArticlesInputButton").click();
    await page.locator(`.myArticleItem[data-article-id="${articleId}"]`).getByRole("button", { name: /打开文章/ }).click();
    await expect.poll(() => page.evaluate(() => Boolean(readingProgressSession?.resumeBaseline))).toBe(true);
    const before = await page.evaluate(() => h.readerFacts());
    expect(before.reading.resume.paragraphIndex).toBe(4);
    expect(before.reading.progress).toBe(0);
    expect(before.proof.observation.revision).toBe("revision:1");
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => h.readerFacts())).toEqual(before);
    const indexing = await page.evaluate(() => ({
      stored: getArticleParagraphIndex("Title\n\nFirst\n\nSecond\n\nThird", "Title\n\nFirst\n\nSecond\n\n".length),
      marker: document.querySelector('#article .word[data-paragraph-index="4"]').textContent
    }));
    expect(indexing).toEqual({ stored: 6, marker: "Paragraph" });
    for (const progress of [0.65, 0.12]) {
      await page.evaluate(value => { const m = getArticleReadingMetrics();
        window.scrollTo({ top: m.startY + value * m.scrollRange, behavior: "auto" }); }, progress);
      await page.waitForTimeout(900);
      expect(await page.evaluate(() => h.readerFacts())).toEqual(before);
    }
    await page.getByRole("button", { name: "打开阅读显示设置", exact: true }).click();
    await page.getByRole("button", { name: "关闭阅读显示设置", exact: true }).click();
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => h.readerFacts())).toEqual(before);
    await page.getByRole("button", { name: "返回上一页", exact: true }).click();
    await expect(page.locator("#myArticlesModal")).toHaveClass(/show/);
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => h.readerFacts())).toEqual(before);
    expect(await page.evaluate(() => ({ calls: h.pushCalls.length, writes: h.serverWrites }))).toEqual({ calls: 0, writes: 0 });
  });

  test("Progress restore: natural clamp and dock-like viewport changes have no movement or upload echo", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(async () => {
      await h.seedObservation(); h.enableWrite(); h.enableAuto(); h.startAuto();
      await openSavedArticle(h.article.id);
    });
    await expect.poll(() => page.evaluate(() => Boolean(readingProgressSession?.resumeBaseline))).toBe(true);
    const before = await page.evaluate(async () => ({ scrollY,
      local: await h.lib.getProgressContext(h.article.id, h.owner, { initialize: false, includeCloudRestore: true }) }));
    expect(before.scrollY).toBeGreaterThan(0);
    await page.setViewportSize({ width: 1280,
      height: await page.evaluate(() => document.documentElement.scrollHeight + 200) });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(before.scrollY);
    // Dock/undock changes the page viewport; no simulated scroll/input event.
    for (const viewport of [{ width: 800, height: 480 }, { width: 1280, height: 900 },
      { width: 1000, height: 560 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => waitForReadingLayout());
    }
    await page.waitForTimeout(1000);
    const after = await page.evaluate(async () => ({
      local: await h.lib.getProgressContext(h.article.id, h.owner, { initialize: false, includeCloudRestore: true }),
      desired: await h.repo.getProgressDesired(...h.args), attempts: await h.attempts(), calls: h.pushCalls
    }));
    expect(after.local.article.reading.resume).toEqual(before.local.article.reading.resume);
    expect(after.local.fence).toEqual(before.local.fence);
    expect(after.local.cloudRestore).toEqual(before.local.cloudRestore);
    expect(after.desired.record).toBeNull(); expect(after.attempts).toEqual([]); expect(after.calls).toEqual([]);
    await page.reload();
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => LingoFlowProgressUploadApp.getState("unused").status)).toBe("inactive");
  });

  test("Progress restore: immediate wheel and keyboard after resize still UPDATE and backward rereading wins", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(async () => {
      await h.seedObservation(); h.enableAuto(); h.startAuto(); await openSavedArticle(h.article.id);
    });
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.mouse.move(500, 400);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("succeeded");
    const first = await page.evaluate(() => ({ writes: h.serverWrites, progress: h.serverProgress.progress }));
    expect(first.writes).toBe(1);
    await page.setViewportSize({ width: 1000, height: 640 });
    await page.locator("body").press("PageDown");
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(2);
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("succeeded");
    const forward = await page.evaluate(async () => ({ progress: h.serverProgress.progress,
      furthest: (await h.lib.getArticle(h.article.id)).reading.progress }));
    expect(forward.progress).toBeGreaterThan(first.progress);
    await page.mouse.wheel(0, -500);
    await expect.poll(() => page.evaluate(() => h.serverWrites)).toBe(3);
    await expect.poll(() => page.evaluate(() => h.auto.getState(h.article.id).status)).toBe("succeeded");
    const back = await page.evaluate(async () => ({ progress: h.serverProgress.progress,
      article: await h.lib.getArticle(h.article.id), calls: h.pushCalls,
      desired: await h.repo.getProgressDesired(...h.args) }));
    expect(back.progress).toBeLessThan(forward.progress);
    expect(back.article.reading.resume.progress).toBe(back.progress);
    expect(back.article.reading.progress).toBeGreaterThanOrEqual(forward.furthest);
    expect(back.desired.record.confirmed).toBeNull();
    expect(back.calls.every(call => call.args.p_mutation.expectedState === "revision")).toBe(true);
  });

  for (const outcome of ["late", "offline"]) test(`Progress restore: ${outcome} read never blocks local Reader or causes a late jump`, async ({ page }) => {
    await page.evaluate(async outcome => {
      h.enable(); localStorage.setItem(LingoFlowProgressRestoreApp.constants.RESTORE_FLAG, "1");
      h.serverProgress = h.readRow({ revision: "revision:1", progress: 0.2, paragraphIndex: 4 });
      const original = h.reply;
      h.reply = outcome === "offline" ? () => h.response(null, 503)
        : (rpc, args) => new Promise(resolve => { h.releaseRead = () => resolve(original(rpc, args)); });
      await h.lib.updateArticleReading(h.article.id, { resume: h.resume.createCheckpoint({ progress: 0.5, paragraphIndex: 8 }, h.fp) });
      await openSavedArticle(h.article.id);
    }, outcome);
    await expect(page.locator("#readerLayout")).toHaveClass(/show/);
    const opened = await page.evaluate(() => ({ paragraph: readingProgressSession.resumeBaseline.paragraphIndex, scrollY }));
    expect(opened.paragraph).toBe(8);
    const delta = await page.evaluate(() => { const metrics = getArticleReadingMetrics();
      return metrics.startY + metrics.scrollRange * 0.65 - scrollY; });
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, delta);
    await expect.poll(() => page.evaluate(async () => (await h.repo.getProgressDesired(...h.args)).record?.confirmed?.checkpoint.progress || 0)).toBeGreaterThan(0.55);
    if (outcome === "late") {
      await page.evaluate(() => { const release = h.releaseRead; h.reply = (rpc, args) => h.response(rpc.endsWith("inventory")
        ? h.inventory([h.serverProgress]) : h.pull([], { nextCursor: args.p_after_cursor })); release(); });
      await expect.poll(() => page.evaluate(() => LingoFlowProgressReadApp.getState().status)).toBe("ready");
    }
    const after = await page.evaluate(async () => ({ article: await h.lib.getArticle(h.article.id), scrollY, calls: h.pushCalls }));
    expect(after.article.reading.resume.progress).toBeGreaterThan(0.55);
    expect(after.scrollY).toBeGreaterThan(opened.scrollY); expect(after.calls).toEqual([]);
  });

  test("Progress restore: late first-device observation is used on next open, never during the first session", async ({ page }) => {
    await page.evaluate(async () => {
      h.enable(); localStorage.setItem(LingoFlowProgressRestoreApp.constants.RESTORE_FLAG, "1");
      h.serverProgress = h.readRow({ revision: "revision:1", progress: 0.2, paragraphIndex: 4 });
      const original = h.reply;
      h.reply = (rpc, args) => new Promise(resolve => { h.releaseRead = () => resolve(original(rpc, args)); });
      await openSavedArticle(h.article.id);
    });
    const first = await page.evaluate(async () => ({ article: await h.lib.getArticle(h.article.id), baseline: readingProgressSession.resumeBaseline }));
    expect(first.article.reading).not.toHaveProperty("resume");
    await page.evaluate(() => {
      const release = h.releaseRead;
      h.reply = (rpc, args) => h.response(rpc.endsWith("inventory") ? h.inventory([h.serverProgress]) : h.pull([], { nextCursor: args.p_after_cursor })); release();
    });
    await expect.poll(() => page.evaluate(() => LingoFlowProgressReadApp.getState().status)).toBe("ready");
    expect(await page.evaluate(() => readingProgressSession.resumeBaseline)).toEqual(first.baseline);
    await page.evaluate(() => openSavedArticle(h.article.id));
    expect(await page.evaluate(() => readingProgressSession.resumeBaseline.paragraphIndex)).toBe(4);
    expect(await page.evaluate(() => h.pushCalls)).toEqual([]);
  });

  test("Progress restore: a superseded Article-open callback cannot initialize the wrong Reader", async ({ page }) => {
    const result = await page.evaluate(async () => {
      await h.seedObservation();
      const other = await h.lib.createArticle({ title: "Other Article", content: "Other Article.\nA second paragraph." });
      let release, entered;
      const ready = new Promise(resolve => { entered = resolve; });
      window.LingoFlowArticleLibrary = { ...h.lib, updateArticleReading: async (id, ...args) => {
        const article = await h.lib.updateArticleReading(id, ...args);
        if (id === h.article.id) { entered(); await new Promise(resolve => { release = resolve; }); }
        return article;
      } };
      const old = openSavedArticle(h.article.id);
      await ready;
      const next = await openSavedArticle(other.id);
      release();
      return { old: await old, next, expected: other.id, actual: activeArticleId, baseline: readingProgressSession.articleId };
    });
    expect(result.old).toBe(false); expect(result.next).toBe(true);
    expect(result.actual).toBe(result.expected); expect(result.baseline).toBe(result.expected);
  });

  for (const missing of ["resume-only", "unanchored", "unknown-parent"]) {
    test(`Progress create: ${missing} cannot acquire movement provenance from a read`, async ({ page }) => {
      const result = await page.evaluate(async missing => {
        h.enable(); h.enableWrite();
        if (missing === "resume-only") await h.lib.updateArticleReading(h.article.id, {
          resume: h.resume.createCheckpoint({ progress: 0.35, paragraphIndex: 4 }, h.fp) });
        else {
          await h.movement(0.35);
          await h.raw("progressDesired", tx => {
            const store = tx.objectStore("progressDesired"), req = store.get(h.args);
            req.onsuccess = () => { const value = req.result;
              value.confirmed.causalBase = { kind: missing === "unanchored" ? "unanchored" : "unknown", parent: null };
              store.put(value);
            };
          });
        }
        const before = await h.snapshot(); await h.createFirst();
        return { before, after: await h.snapshot(), attempts: await h.attempts(), calls: h.pushCalls };
      }, missing);
      expect(result.calls).toEqual([]);
      expect(result.attempts).toEqual([]);
      expect(result.after.article).toEqual(result.before.article);
      expect(result.after.records.progressDesired).toEqual(result.before.records.progressDesired);
    });
  }
});
