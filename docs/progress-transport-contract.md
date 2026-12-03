# Progress one-shot transport foundation (B3-3B-2B-1)

This slice implements injected/mock HTTP only. It does **not** enable Progress
Cloud Sync. No migration, CREATE, worker, retry scheduler, pull, inventory,
bootstrap, UI event caller, or rollout is added.

## Capability and authority

The official coordinator entry is
`LingoFlowProgressLocalDesired.dispatchProgressCloudAttempt(ownerId, bindingId, articleId, attemptId)`.
It is lazy and returns `transport-not-configured`: there is deliberately no
default `window.fetch` implementation in this slice.

An explicit `createCloudDispatcher({ fetchImpl, deadlineMs? })` capability returns
the same four-identity dispatch function. Mock tests inject HTTP here. Caller
payloads are never accepted. The service has no arbitrary-mutation POST API or
IndexedDB writes; the repository has no HTTP. No automatic production caller
invokes either dispatch entry.

Reserve and dispatch are distinct: the caller first explicitly reserves a
prepared attempt into durable `may_have_sent`. Dispatch never reserves it.
`prepareProgressCloudDispatch` is read-only and checks authenticated owner,
current binding, workspace transition, strict attempt/provenance, UPDATE-only
request and unresolved scope occupancy. It permits `may_have_sent` or eligible
`settlement_attention`; the latter passes `prepareProgressReceiptRecovery` and
its final transactional eligibility check without rewriting the attention.
All other attempt states are refused. A retry reads the original frozen request,
not the newest Resume/desired; no new attempt or mutation ID is minted.

## Wire representation

The private serializer derives only from the validated immutable request. It
checks exact keys and types, revision within PostgreSQL bigint, UPDATE-only
expected state, finite progress 0–1 and integer paragraphIndex 0–2147483647.
Null paragraphIndex, coercion, extra fields, defaults and CREATE fail closed.
There is no persisted wire copy or second payload authority.

Fixed mutation order: mutationId, articleId, expectedState,
expectedProgressRevision, parentReadingEpoch, contentFingerprint, progress,
paragraphIndex. Fixed envelope order: p_expected_owner_id, p_mutation. Values
are not rounded, clamped or normalized. Cloning/reversed insertion order/IDB
reloads serialize identically with the same mutation ID and revision string.

## Auth, cancellation and transactions

Generation is captured synchronously at dispatch entry, before any await.
The durable cloudMutationId is bound at the first validated repository read,
before auth awaits, and must match the final read and response-time read.

Existing verified Auth context establishes the owner. Token and user ID are
then read together from a **single SDK session object**, checked against that
verified owner and synchronous Auth state. The independent getAccessToken API
is not used. Session/token remain call-local memory; none are returned,
persisted or logged.

Every existing `lingoflow:auth-state` trust notification invalidates Progress
generation, including authenticating/session verification after SDK refresh,
session loss and same-user logout/relogin. Account Switch also invalidates it.
Generation is cancellation only, not a sequence, revision, epoch or clock.

The final sendable repository read and synchronous owner/generation/identity
check are followed directly by HTTP, with no intervening await. A late response
rechecks binding, owner, generation and durable attempt/mutation identity before
ordinary settlement. Scope loss drops the response, leaving durable state
unresolved in its original binding.

Settlement rechecks scope after its async local coverage reads and inside its
SyncDB transaction. The transaction captures all queued IDB request completion
events; a changed guard aborts **all** writes, including nested observation or
evidence writes. Active transactions also subscribe to generation/AbortSignal
invalidation, closing the interval between the last request and commit. The
binding is checked in the same transaction that writes settlement. Listeners
are removed on transaction termination. No crypto/network await occurs there.

## Deadline and result semantics

Default deadline is 10 seconds, injectable for deterministic tests. It covers
auth, repository guards, fetch/headers/body and settlement. AbortController,
Promise.race, monotonic deadline checks and a finished-call guard ensure that
an auth/body continuation arriving after return cannot send or settle. Abort
does not prove the server did not execute: it does not rewind or terminalize an
attempt. A call performs at most one HTTP operation; another attempt requires
another explicit invocation with the same durable identity.

Network rejection, timeout, non-2xx other than 401/403, malformed JSON and
unknown parser results are unknown/unresolved. 401/403 or structured
authentication-required are auth-paused/unresolved. Valid responses go through
the existing ProgressCloudResult parser and ordinary repository settlement:
applied/unchanged/idempotent canonical replay, CAS terminal hints, reason-specific
parent evidence and mutation-id-reuse attention. No transport-specific CAS or
recovery settlement is introduced. Newer confirmed/pending/localSeq are protected.
Coverage remains point-in-time advisory (P3), never send authorization.

Duplicate sends from two tabs are allowed with the exact same body/ID. Server
idempotency and local transactional settlement provide correctness, not Web
Locks. Progress dispatch does not mutate Article content/outbox/projection.

## Zero LIVE and next gate

New tests use fake session material and injected HTTP, block external network,
spy on all real Progress endpoint requests and assert zero. They disable the
unrelated Article background worker through its existing injected gate so
fixture capture cannot masquerade as a Progress side effect. Existing Article
runtime/Auth regressions are run separately without that isolation.

Before first authenticated UPDATE: strict review must accept this slice; a
separate explicit LIVE gate must wire actual HTTP, obtain a dedicated already
existing Progress revision and safe owner/binding context, and verify real
authenticated UPDATE/replay/unknown recovery. No CREATE discovery is added here.
Future LIVE browser configuration must use `trace: "off"`, `video: "off"`, no
HAR recording and no credential-bearing request logs. This slice does not load
credentials or execute that gate. The historical old-owner/new-binding reclaim
problem remains deferred before Progress bootstrap/rollout.

## V0.8 Auto Sync Phase 1: opt-in product reads only

The normal page now loads `progress-sync-read-coordinator.js`. Its default is
OFF. A developer must explicitly set `lingoflow_progress_read_dev` to `"1"` in
this test browser's localStorage; it is additionally restricted to dedicated
test owner `db4f9c1c-4563-47a9-8649-150a4fb87a6a`. This is a rollout restriction,
not authorization: the normal Auth identity and server RLS/RPC checks still apply.
No UI, Terminal JWT, fixture seed or SQL is needed by the product read path.

An Article `active/synced` notification, foreground/online, or page load requests
a background read. Only active, cloud-eligible local Articles with a trusted
matching parent and safe Article bootstrap are targets. The reader completes
bounded inventory (10/page, at most 20 pages), then bounded pull from that same
high-water. It publishes no observations from an incomplete/failed scan. Only a
completed inventory plus catch-up can establish absence. Network/auth/parse
failure remains UNKNOWN and never clears previous evidence. Each publication
checks the original owner/binding, generation, and parent in the existing
guarded SyncDB transaction. Epoch/body mismatch is deferred, not called absent.

Only `progressRemoteObservations` is written. No reading scope is initialized,
Resume/furthest/lastReadAt is applied, desired or attempt is created, or Article
mutation is captured. The UPDATE transport's default remains unconfigured;
CREATE/UPDATE, automatic Resume restore, incremental durable pull scheduling
and old-binding re-claim are NOT enabled. Read failure does not delay Reader.

## V0.8 Auto Sync Phase 2A: explicit first CREATE

`progress-sync-create-coordinator.js` provides the normal client entry
`LingoFlowProgressCreateApp.createFirstProgress(articleId)`. It registers NO
upload listeners or timers. The separate `lingoflow_progress_create_dev` flag
defaults OFF and only permits the same dedicated test owner as Phase 1. Merely
enabling either flag or reading/scrolling sends no Progress writes. A caller
must explicitly invoke the entry; scheduling is deferred to Phase 2B.

For a new attempt it requires a successful fresh Phase 1 read (therefore the
read flag must also be enabled), trusted absence, current confirmed movement
and compatible active/cloud-eligible parent with a safe Article bootstrap.
It reuses prepare/postflight -> reservation -> immutable RPC -> settlement.
The request uses `expectedState: "absent"`, `expectedProgressRevision: null`.
Server absent-CAS is already deployed: an existing row conflicts, never turns
this request into UPDATE. Success/replay must be `applied`, revision 1. No new
schema, store, migration or production UPDATE scheduler is introduced.

A real movement may predate the absence read. The CREATE-only prepare transaction
may anchor its UNKNOWN base to the newly proven absence ONLY if it already has
a trusted frozen active parent compatible with the current epoch/body, the
exact current movement fence, checkpoint and local sequence. Anchor + attempt
are committed in ONE SyncDB transaction after all gates pass. It does not mint
a movement or change Resume/lastReadAt/furthest. Generic observation writes
still never rebase desired. A known revision, legacy unanchored record, unknown
parent, import-only Resume or incompatible epoch cannot use this exception.

UNKNOWN retains `may_have_sent` and the original immutable request. Repeated
`createFirstProgress` calls do not resend it or allocate another ID, including
after reload. The separate explicit
`retryFirstProgress(articleId, originalAttemptId)` can replay that exact request
after owner/binding/parent/feature revalidation, using the existing idempotent
server receipt. It never refreshes the request from newer desired. Incompatible
parent/absence or settlement attention stops for review rather than resetting
the attempt. CAS conflict is durably terminal with revision/cursor hints; no
cloud overwrite, automatic UPDATE, automatic rebase or automatic retry follows.

## V0.8 Auto Sync Phase 2B: movement-triggered uploads (test opt-in)

`progress-sync-upload-coordinator.js` consumes only
`lingoflow:progress-movement-saved`, emitted by `writeRealMovement` after both
the conditional Resume write and durable desired promotion succeed. It does
not listen to scroll directly or scan/drain desired on startup, restore,
import, focus, online, or reload. Local-only/failed writes and crash recovery
emit no upload notification. Local persistence never awaits the network.

The independent `lingoflow_progress_upload_dev` flag defaults OFF and is
restricted to the same dedicated owner as the reader/CREATE flags. Phase 1's
read flag is also required; an automatic CREATE additionally requires Phase
2A's CREATE flag. Flags are opt-in routing, never Auth/RLS authority. None is
enabled by this implementation. `LingoFlowProgressCreateApp.uploadProgress`
is the gated writer used by the scheduler, reusing the existing transport,
reservation, immutable attempt, CAS and settlement protocol for both modes.

Each Article has a 750ms debounce and one running job. New committed movements
replace the queued intent (including backward positions, not max progress).
An upload starts with a successful fresh inventory/catch-up read: trusted
absence selects CREATE, a compatible revision selects UPDATE, unknown/errors
pause. The reader reports the Article IDs actually verified by that scan;
writers require their target to be included. A skipped incompatible row cannot
authorize CREATE/UPDATE using an older cached observation. Unsent
prepared/awaiting proposals can be safely superseded once to
coalesce a newer confirmed movement; may-have-sent is never superseded.

The transaction that freezes an automatic attempt may anchor an UNKNOWN real
movement to its first compatible trusted observation. It may also advance a
later movement's base through this binding/scope/lifecycle's OWN successful
attempt results, only when that exact chain reaches the current observation.
It cannot rebase onto another device's newer revision, a failed attempt,
unanchored/imported Resume, another epoch, or an unresolved local movement.
Anchoring and attempt creation are atomic in SyncDB, with LibraryDB preflight
and postflight, not a claimed cross-database transaction. Neither settlement
nor generic observations rewrite newer desired. Checkpoint/action/localSeq
are preserved; no synthetic reading action is created.

Automatic UPDATE additionally revalidates local active body/lifecycle/scope,
Article parent/bootstrap/conflict/outbox and frozen observation before and
after asynchronous Auth work. A successful earlier upload leaves later
desired intact; confirmed success or a known pre-send local coalescing race can
drain newly queued movements. Without a new committed movement neither schedules
another job.
UNKNOWN retains the same attempt/mutation/body and stops that Article; CAS
retains terminal conflict evidence and also stops. No upload retry timer or
forced UPDATE exists. Explicit recovery remains separate. Other Articles
continue independently. Auth/pagehide/Article-runtime suspension cancels
in-memory jobs without deleting durable state; after a pre-send deferral a
new successful movement is needed to schedule again. There is no automatic
Resume restore, offline startup drain, production rollout or schema change.

## V0.8 Auto Sync Phase 3: conservative cloud Resume restore

`progress-sync-restore-coordinator.js` is called by `openSavedArticle` before
Reader session initialization/baseline. `lingoflow_progress_restore_dev` is
independent, defaults OFF, and permits only the existing dedicated test owner.
It reuses the real Auth/private generation, Article runtime and binding guards.
The read flag controls network reads; restore never bypasses it to fetch data.

Only a validated, compatible cached revision Observation can be applied.
Active parent/body/epoch, bootstrap, owner/binding/scope, conflict and all local
desired/pending/attempt states are revalidated. UNKNOWN or terminal attempts,
unsettled desired and unproven legacy/imported Resume block restore. A safe
local position is either pristine (no Resume or furthest history), an exact
locally acknowledged successful movement, or a previously cloud-restored
position with matching scope/fence/provenance. No client timestamp orders data.

Restore preflights LibraryDB, then holds a short **readonly SyncDB barrier**
over the actual parent/observation/desired/attempt authorities through the
LibraryDB CAS commit. Writer-first pending state blocks; barrier-first SyncDB
writers queue until release. The LibraryDB write independently compares body,
scope, transition, complete fence, prior Resume/reading and prior origin proof.
Auth, reader movement/navigation, barrier failure or deadline invalidation
aborts an in-progress local write. This is serialization + conditional commit,
NOT a claimed atomic transaction spanning two databases. A stale movement
prepared in another tab must still pass the existing LibraryDB fence; it may
be deferred/quarantined rather than silently overwriting the restored Resume.

The small origin proof lives at `progressControl[cloud-resume:<articleId>]` in
the EXISTING LibraryDB store. Resume, incremented non-action fence and proof
commit atomically in that database. An ordinary changed/imported Resume,
lifecycle or workspace rotation invalidates the proof by fence/scope mismatch.
There is no DB version/store migration or Backup schema change; proof is not
part of portable Backup and is never a movement action or cloud authority.

The local-only budget is 250ms. Opening never awaits HTTP. An async Phase 1
read may refresh Observation for the NEXT open, but no late result updates or
scrolls the current session, even if the user has not moved. First-device
restore can happen on first open if startup already cached a compatible row;
otherwise the first open stays local and the next explicit open can restore.
Duplicate opens with the same trusted position are no-ops. Restore writes no
desired/attempt/outbox, emits no saved-movement notification, and changes no
furthest/lastReadAt (normal Article-open lastReadAt behavior remains unchanged).
Subsequent genuine reading still uses Phase 2B. No production flags are enabled.

## Single-Article developer write scope

`lingoflow_progress_write_article_id_dev` is a separate, unset-by-default
localStorage configuration containing ONE exact Article ID string. It is not
a title, JSON array, comma-separated list or prefix. Empty, padded, unavailable
or nonmatching configuration denies Progress HTTP writes. No implementation
sets this key or enables any of the four existing flags. The dedicated-owner,
Auth, workspace, parent, CAS, idempotency and UNKNOWN gates remain unchanged.

The scheduler checks this scope when accepting a committed movement, running
a delayed job and scheduling another movement. Explicit CREATE/upload/replay
coordinators check it before preparing work and include it in their ongoing
scope guard. The shared Cloud Service checks it independently at entry and
again against the repository's frozen request Article ID immediately before
HTTP, after all Auth/repository awaits. Thus manual calls to the dispatcher or
Cloud Service cannot bypass the write scope with a permissive caller guard.
Queued jobs and Auth-delayed sends must honor the CURRENT configured ID; no
allowlist-specific retry or state deletion is introduced. An HTTP request
already invoked cannot be undone by later changing configuration.

This scope restricts Progress cloud CREATE/UPDATE, not normal local
Resume/desired persistence, Article Sync, read-only inventory/pull or restore.
It is a developer accident-prevention fence, not server authorization or a
defense against arbitrary modified JavaScript/direct HTTP. Existing documents
loaded before this patch cannot gain the guard retroactively. Before LIVE,
with Upload OFF, reload/reopen every relevant test document to load this code;
other same-origin tabs share localStorage. This implementation performs no
browser configuration or LIVE operation.

To obtain the test ID later without reading credentials, open an unfiltered,
loaded "My Articles" list, then use this DOM-only Console inspection. Title
matching is ONLY for human identification here; production gating compares IDs:

```javascript
(() => {
  const list = document.getElementById("myArticlesList");
  if (location.origin !== "http://127.0.0.1:4173" ||
      list?.dataset.state !== "ready" || list.dataset.view !== "active" ||
      list.dataset.filter !== "all" || list.dataset.searchQuery !== "") {
    return console.log({ status: "UNKNOWN", reason: "Show the loaded, unfiltered active list first" });
  }
  const matches = [...list.querySelectorAll(".myArticleItem[data-article-id]")]
    .filter(item => item.querySelector(".myArticleTitle")?.textContent === "A Quiet Day in the City");
  console.log(matches.length === 1
    ? { status: "FOUND", articleId: matches[0].dataset.articleId }
    : { status: "UNKNOWN", reason: "Target missing or title not unique" });
})();
```

Review the exact returned ID before any separately authorized configuration or
LIVE action. Merely obtaining/configuring an ID never drains existing desired.

## Internal personal-trial settings and explicit safe start

Settings → Account and Sync contains a small Progress trial section, visible
only to the existing dedicated test owner on HTTP localhost/127.0.0.1/[::1]
port 4173. This visibility rule is not server authorization. Opening it or
choosing “查看本地状态” never calls Auth session APIs, HTTP, restore, or upload.
With all four flags OFF, a current authenticated owner, matching active Article
runtime/binding/generations can initialize a missing LibraryDB `workspace` row.
The existing SyncDB → LibraryDB barrier order holds binding/desired/attempt
authorities readonly until the metadata transaction completes (250 ms bound).
Existing valid scopes are unchanged; mismatched/malformed scopes and workspace
transitions fail closed. A missing scope with retained desired/attempt records
or fence actions also fails closed rather than inventing new provenance.
This initialization never changes Articles, Resume, Fence, Desired, Attempt,
flags or allowlist, and is not a start/send permission. The selector retains
its owner/scope/fence/active/size checks. Local-only target diagnostics report
whitelisted statuses and error classes without content, tokens or raw errors.
The view displays
the existing exact-ID allowlist, four flags, compatible cached Observation and
pending/confirmed/quarantined/attempt diagnostics. A retained empty desired
record or succeeded covered attempt is not itself an unsynced action. The
cache is not a real-time server statement; UNKNOWN is never absence.

“检查同步状态” is a separate, explicit read while all four flags remain OFF
and no managed-start marker exists. It reuses the production Inventory/Pull
reader, validators and completed scan, but never publishes Observation or any
other persistent fact. Local Resume/Fence, desired, attempts, binding and Reader
dirty/generation state are read before/after HTTP; changed or unprovable facts
produce UNKNOWN. The result contains only in-memory position/action summaries
and check time, not records, content or credentials. Completed settlement and
retained covered confirmed records are distinct from unsynced real movements;
UNKNOWN/conflict/pending actions remain untouched. Fresh absence requires the
entire validated inventory and catch-up and cannot contradict known history.
Failures never reuse a cached checkpoint as this query's result. Later settings
refreshes label prior results as historical; scope changes cancel/discard them.
This button does not initialize workspace metadata, restore Reader, prepare,
settle/replay, enable flags, grant/revoke a permit, or change the exact allowlist.
Start stays unavailable during a check and always performs its own revalidation.

The status view remains advisory. “开始试用” is now an explicit, coalesced
button operation, available only with local Web Locks support. Web Locks
serialize concurrent trial starts; they do NOT replace DB or sending fences.
The user may choose ONE exact Article ID from the current workspace's local
articles while all flags are off. Selection never starts synchronization.

Startup requires all flags off, a ready Auth/Article context, trusted parent,
LibraryDB scope/fence, and a read-only Reader cancellation token that includes
dirty and queued-but-uncommitted saves. It captures initial local evidence,
then performs a fresh normal Inventory/Pull through a dedicated instance of
the existing read coordinator. This explicit guarded read works with all four
flags still OFF; errors/UNKNOWN are not absence. No lifecycle is installed on
that instance. Auth generation, binding, whitelist, parent, Reader action or
local-state changes during the read invalidate startup.

Provisional arming uses the existing restore ordering: a bounded (250ms)
readonly SyncDB barrier, then a readonly LibraryDB transaction comparing the
original Article/Resume/fence/scope/restore proof. Both remain held through the
synchronous flag writes, but those writes do NOT grant transport access. The
repository retains its generation guard through both transaction completions.
The caller rejects even a provisional `started` result if its captured scope
was invalidated, then re-reads binding, local context, SyncDB facts and attempts
before the final synchronous permission grant. A lost/aborted barrier refuses activation. This
is a narrow local configuration cut, NOT a cross-database atomic write or
permission to send later without the existing full dispatch checks.

Pending/quarantined/UNKNOWN/conflicted records block. Confirmed is not assumed
successful: exact local/causal evidence distinguishes an unsynced movement
(requires a separate future confirmation flow) from unknown provenance. Both
remain blocked and untouched. A proven covered, retained confirmed record is
allowed but NOT replayed or cleared. Pristine, proven cloud-restored, or exactly
acknowledged local Resume can start; legacy/imported/unproven Resume cannot.

`lingoflow_progress_trial_start_pending` is a durable managed-trial guard.
A raw token means pending; `active:<token>` still requires THIS Document's
private, non-transferable transport permit. `blocked:<token>` denies writes.
Both the entry and final HTTP boundary use this check. All flags are written
and read back (Upload last) while the token is pending and the permit inactive.
Only after repository completion and caller postflight succeed is the token
marked active and its permit granted, without another await. The permit is
bound to exact Article/owner and captured Auth/workspace/parent generation;
genuine subsequent reading is allowed, not generation changes.

Auth changes and pause revoke the private permit BEFORE attempting any flag
rollback. Revocation cannot be reversed by a stale success result or four ON
flags. If storage rollback fails, a surviving pending/active/blocked token
requires a live matching permit that no other/new Document possesses. The
failed current Document is denied independently of storage success. Pause
removes the token only after confirming all flags are zero. A reload/new
Document must explicitly recheck/start again; it cannot inherit write access
from persisted flags. This is an intentional fail-closed trial restriction,
not automatic resumption. Startup emits no movement
event and sends no Progress CREATE/UPDATE: only subsequent genuinely saved
reading movements reach the unchanged scheduler, CAS, and settlement gates.
No experiments are enabled on load, and no old attempt is retried by startup.

An explicit “暂停同步” sets Upload, CREATE, Restore, Read to `"0"`, verifies
them, stops the existing scheduler and cancels in-flight Progress reading.
Pause affects the current browser profile, not other profiles. Storage denial
is reported rather than claiming success. Same-origin current
tabs observe the configuration through the storage event and normal send gates.
Already-invoked HTTP cannot be recalled: its durable attempted/UNKNOWN state
must remain for later review. No Resume, desired, attempt, fence, Article,
allowlist, fixture journal, backup, or cloud data is deleted or rewritten.

## V0.8 opt-in Progress Sync

In Settings → Account & Sync, a signed-in user can enable Progress Sync for
this browser and its current account/workspace. The default is off. The
stored setting is a preference. Reload and reauthentication require a new
in-memory grant after verifying the session, binding and current Article
runtime. Signing out, changing scope or disabling revokes the old grant.
Other browser profiles have their own setting.

Only a newly committed reading movement captured under the current grant can
enter the upload queue. Its owner, binding, Article ID, action and sequence
must match at attempt preparation and the final HTTP boundary. Article
eligibility, Parent, version CAS, immutable requests and settlement are
unchanged. Enabled settings and reconnects do not scan or send old actions.
Cloud restore remains local-first and never creates an upload event. If the
cloud observation arrives after the first open, the next open can use it.

An unresolved or conflicting Article keeps its local reading position and
evidence. Check again refreshes observations. The Reader can pause that
Article for the current page, and other Articles continue independently.
An explicit receipt check reuses the original request and mutation ID. It can
finish the original mutation if the server had not received it and its
original CAS still succeeds. An equal checkpoint alone cannot settle a
request. If the exact result remains uncertain, the original record stays
available for review.

For a confirmed version conflict, the user sees both positions. A choice
rechecks the observation and local checkpoint. Keeping local freezes a new
CAS request against the verified cloud revision. Using cloud applies a
fenced local restore with no upload or Furthest change. The original
conflict and selected evidence are retained. If the local restore commits
and the SyncDB archive fails, the exact restore proof permits explicit
completion later without moving Resume a second time. Disabling stops new requests.
An already-sent request may still finish, so its record is retained.

The old single-Article switches and diagnostics remain local-development
tools. The existing authenticated RPCs enforce ownership and versioning on
the server. This product entry needs no database migration.

The reader scans Inventory with a fixed high-water, then catches up from
that cursor. Batches yield after 20 pages and continue with the same scoped
state. A complete Inventory and Pull are both required to confirm absence.
Repeated rows, cursor faults, interrupted scopes or an exhausted time budget
stop the scan without publishing partial results. The scan budget is two
minutes, independent of record count.
