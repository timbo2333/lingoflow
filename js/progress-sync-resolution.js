(function() {
  "use strict";

  const no = { status: "not-ready" };
  const authorizedRequests = new WeakSet();
  const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const argsFor = (owner, articleId) => [owner.ownerId, owner.bindingId, articleId];

  async function inspect(owner, articleId, guard) {
    try {
      const repo = window.LingoFlowSyncStateRepository, flow = window.LingoFlowProgressLocalDesired;
      const args = argsFor(owner, articleId);
      const read = await window.LingoFlowProgressReadApp.readFresh(guard);
      if (!guard()) return no;
      const attempts = await repo.listProgressCloudAttempts(...args);
      if (!guard() || attempts.status !== "ready") return no;
      const unknown = attempts.attempts.filter(item => ["may_have_sent", "settlement_attention"].includes(item.status));
      if (unknown.length) {
        if (unknown.length !== 1) return no;
        const attempt = unknown[0];
        const eligible = attempt.status === "may_have_sent" ||
          (await flow.prepareReceiptRecovery(...args, attempt.attemptId)).status === "recoverable";
        return guard() && eligible ? { status: "receipt", attempt } : no;
      }
      if (read.status !== "ready" || !read.verifiedArticleIds?.includes(articleId)) return no;
      const local = await flow.cloudAttemptPreflight(owner, articleId, true);
      if (!guard() || local.status !== "ready") return no;
      return await repo.getProgressConflictChoice(...args, local.local, guard);
    } catch { return no; }
  }

  async function apply(owner, articleId, choice, selected, guard) {
    try {
      const args = argsFor(owner, articleId);
      const flow = window.LingoFlowProgressLocalDesired, repo = window.LingoFlowSyncStateRepository;
      const captured = await flow.captureCloudResponseContext(owner.ownerId, owner.bindingId, guard);
      const current = captured?.guard;
      if (!current?.()) return no;
      const verified = await inspect(owner, articleId, current);
      if (!current() || !same(verified, choice)) return { status: "changed" };
      if (selected === "cloud" && verified.status === "ready") {
        return await repo.restoreProgressResume(...args, current, verified.choice);
      }
      let attempt;
      if (selected === "receipt" && verified.status === "receipt") {
        // The RPC can return the original canonical receipt by mutation ID
        // and exact body. If it never received the request, its original CAS
        // still applies. This path is called only by the explicit user action.
        attempt = verified.attempt;
      } else if (selected === "local" && verified.status === "ready") {
        const prepared = await flow.prepareCloudAttempt(...args, "auto", undefined, verified.choice, current);
        if (!current() || prepared.status !== "prepared") return no;
        attempt = prepared.attempt;
        const reserve = await flow.reserveCloudAttemptForDispatch(...args, attempt.attemptId);
        if (!current() || reserve.status !== "may_have_sent") return no;
      } else return no;
      const resolution = Object.freeze({ ...owner, articleId, attemptId: attempt.attemptId, kind: selected });
      authorizedRequests.add(resolution);
      const dispatch = flow.createCloudDispatcher({ fetchImpl: window.fetch.bind(window),
        requireCurrentParent: true, scopeGuard: current, subscribe: current.subscribe,
        resolution });
      return await dispatch(...args, attempt.attemptId);
    } catch { return no; }
  }

  window.LingoFlowProgressResolution = Object.freeze({ inspect, apply,
    allowsTransport: request => authorizedRequests.has(request) });
})();
