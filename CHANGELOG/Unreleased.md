## Unreleased

### NOVA Fork

- Reapplied the fork onto upstream `v2026.12.2` (previously rebuilt on `v2026.11.10`; SE run #1559, nova-openclaw#251). Carried forward: the `extensions/agent-identity-env/` plugin (`OPENCLAW_AGENT_ID`/`CLAWDBOT_AGENT_ID`/`OPENCLAW_SESSION_KEY` injection via the `resolve_exec_env` hook, replacing the old core-file patch whose target `src/agents/bash-tools.exec.ts` no longer exists), provider-refusal-triggers-model-fallback classification (`refusal` failover reason added to `FAILOVER_REASONS` across `src/agents/failover/*`, `packages/ai/src/providers/*`, and `packages/gateway-protocol/src/failover-reasons.ts` — carved out of the terminal-error gate and auth-profile rotation, but still advancing model fallback), synthetic `db:`/`fallback:` bootstrap path identifier preservation in `sanitizeBootstrapFiles` (`src/agents/bootstrap-files.ts`), the xurl `SKILL.md` media-upload-defaults warning, the dispatcher `markComplete` defence-in-depth coverage (`src/auto-reply/dispatch.test.ts`), and startup lease TTL scaling plus the agent-progress heartbeat pump (`src/infra/startup-migration-checkpoint.ts`, `src/state/openclaw-database-preflight-agent-scheduler.ts`). The bundled `himalaya` skill is intentionally kept in the repo per #212 scope; NOVA's running install removes it separately as post-deploy cleanup.

  Dropped from this reapply, with cause:
  - `66398bf` (dispatcher-registry/run-loop-drain log-detail-cap enhancement): its only consumer, `src/cli/gateway-cli/run-loop-drain.ts`, was deleted upstream in v2026.11.5 and remains deleted in v2026.12.2. The enhancement itself (the `ReplyDispatcherRegistration` type, per-dispatcher `sessionKey`/`runId` fields, `getPendingReplyDetails()`) is **not** upstream and has no remaining consumer; the unrelated `markComplete` defence-in-depth behavior bundled in the same original commit was independently preserved via `dispatch.test.ts`.
  - `d8af674` (env-var-count-budget.txt reconstruction): dropped because the v2026.12.2 reapply updates the budget directly against the upstream tag base (465 OPENCLAW_* names) plus the fork's declared `+2` delta for `agent-identity-env` (= 467).
  - `16eac5e` (Signal drain): dropped per I)ruid's ruling — Signal is unused.
  - `92346895` + `0d02944` (reply-dispatcher fix): unnecessary — upstream has carried the equivalent fix since v2026.11.3.
  - version-suffix patch: dropped (#212).

  Full patch audit, classification rationale, and staging/QA validation: (#251, #212, #1559).
- NOVA fork: exclude `extensions/codex/` from the bundled dist (`openclaw.build.bundledDist: false` and `openclaw.release.publishToClawHub`/`publishToNpm` disabled); Codex is unused in NOVA's deployment and including it in dist fails validation when `plugins.entries.codex` is absent. (#1530)
- NOVA fork: `agent:bootstrap` hook context now carries optional `sessionLabel` (the bootstrapping session entry's spawn label) and `model`/`modelProvider` (the resolved PRIMARY model for the run, including sessions_spawn overrides) — nova-openclaw#268. Populated at the two run call sites (`commands-system-prompt.ts`, and the cli-runner path via the new `cli-runner/bootstrap-context-run.ts` sibling) and threaded through `bootstrap-files.ts`; genuinely absent when the session has no label or no resolved model, including non-subagent sessions and unlabeled subagent spawns. Additive optional fields, no behaviour change for existing hook consumers. Enables same-agent focus subagent bootstraps to read their `Focus[<domain>]` label (nova-mind#850) and model-aware bootstrap sizing (nova-mind#767/#795/#854) without internals lookups. (#268)
- NOVA fork follow-up (#268): the overflow-compaction re-bootstrap (`prepared-compaction-runtime.ts`, extracted into `embedded-agent-runner/compaction-bootstrap-context.ts`) now carries the same `sessionLabel`/`model`/`modelProvider` parity fields as the ordinary-turn call sites — an overflowing session no longer re-bootstraps a smaller `agent:bootstrap` hook context than a normal turn. Same optional-field contract: no resolved model → both model fields absent. (#268)

### Changes

- Setup: `openclaw setup --baseline` no longer writes the starter workspace files (`AGENTS.md`, `SOUL.md`, `IDENTITY.md`, `USER.md`, `BOOTSTRAP.md`) or runs `git init`; the agent's first conversation creates them. Scripts that edit the generated templates right after baseline setup should ship their own files instead; the first conversation keeps existing files.

### Fixes

- Control UI: keep automation editor actions flush with the scroll area's bottom, including on narrow screens and when editing job scratch. (#172176) Thanks @brandon-julio-t!
