#!/usr/bin/env node
"use strict";

// Journal reconciliation only. No browser, JWT reader, HTTP client or mutation
// adapter. Default/help are zero IO; execution requires separate authorization.
const fixture = require("../tests/progress-live-fixture-helpers");
const { createJournalStore } = require("./progress-live-fixture-prepare");

function optionsFromArgs(args) {
  const options = { dedicatedTestAccount: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--reconcile-article-only") options.reconcileArticleOnly = true;
    else if (args[i] === "--dedicated-test-account") options.dedicatedTestAccount = true;
    else if (args[i] === "--dry-run") options.dryRun = true;
    else if (args[i] === "--help") options.help = true;
    else if (args[i] === "--journal") {
      const value = args[++i];
      if (!value || value.startsWith("--") || options.journalPath) throw new Error("invalid-reconciliation-options");
      options.journalPath = value;
    } else throw new Error("invalid-reconciliation-options");
  }
  if (options.dryRun && options.reconcileArticleOnly) throw new Error("invalid-reconciliation-options");
  return options;
}

async function main(env = process.env, args = process.argv.slice(2), dependencies = {},
    write = text => process.stdout.write(text)) {
  const counts = { articleSetup: 0, progressSeed: 0, productionClientUpdate: 0, productionClientCreate: 0 };
  let options, result;
  try { options = optionsFromArgs(args); }
  catch { write(JSON.stringify({ status: "NO-GO", reason: "invalid-reconciliation-options", ...counts }) + "\n"); return 2; }
  if (options.help) {
    write("Usage: node scripts/progress-live-fixture-reconcile.js [--dry-run]\n" +
      "Separate authorization required: --reconcile-article-only --dedicated-test-account --journal <existing-private-temp-dir>/preparation.json\n");
    return 0;
  }
  if (!options.reconcileArticleOnly) result = { status: "DRY-RUN", reason: "explicit-reconciliation-required", ...counts };
  else if (!options.journalPath) result = { status: "NO-GO", reason: "existing-journal-required", ...counts };
  else {
    // Lazily create the store only after gates pass. The supplied IO object
    // contains only a read-only inspector plus existing local journal methods.
    let store;
    const getStore = async () => store ||= await (dependencies.createJournalStore || createJournalStore)(options.journalPath);
    result = await fixture.reconcileArticleJournal(env, options, {
      acquireJournalLock: async () => (await getStore()).acquireJournalLock(),
      releaseJournalLock: async () => store.releaseJournalLock(),
      readJournal: async () => store.readJournal(), writeJournal: async value => store.writeJournal(value),
      inspectServer: dependencies.inspectServer || fixture.inspectFixtureServer
    });
  }
  write(JSON.stringify(result, null, 2) + "\n");
  return ["DRY-RUN", "reconciled"].includes(result.status) ? 0 : 2;
}

if (require.main === module) main().then(code => { process.exitCode = code; }, () => {
  process.stderr.write("NO-GO: article journal reconciliation failed.\n"); process.exitCode = 2;
});
module.exports = { main, optionsFromArgs };
