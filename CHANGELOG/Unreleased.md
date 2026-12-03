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

### Changes

- Control UI: show a dismissible Inbox notice in the last day of a Google AI Ultra plan sign-in, with a link to sign in again in Models. Dismissals stay saved for that sign-in after reloading.
- Setup: `openclaw setup --baseline` no longer writes the starter workspace files (`AGENTS.md`, `SOUL.md`, `IDENTITY.md`, `USER.md`, `BOOTSTRAP.md`) or runs `git init`; the agent's first conversation creates them. Scripts that edit the generated templates right after baseline setup should ship their own files instead; the first conversation keeps existing files.
- Models: OpenAI-protocol routes that accept the `strict` tool field (native OpenAI, Azure OpenAI, OpenRouter, or `compat.supportsStrictMode: true`) now send every tool with `strict: false`. Strict tools measured slower on gpt-6.2-sol (about +0.4 s per request) with no fewer invalid tool arguments. Custom endpoints that do not declare the field send tools exactly as before.

### Fixes

- Google: `google/gemini-4-neon` and `google/gemini-4-carbon` run with a Gemini API key again. Since 2026.12.1, a run with only a Gemini API key stopped before the request with "This model route requires a subscription account, but this run requires an API key." With both a Google AI Ultra plan sign-in and a key, OpenClaw still uses the plan and does not move a plan turn to the key unless an explicit auth order allows it.
- Google: usage reports price Gemini API key requests on `google/gemini-4-neon` ($3 input, $15 output, $0.15 cached input per million tokens) and `google/gemini-4-carbon` ($4, $20, $0.20) at Google's Standard paid-tier rates instead of $0. Google AI Ultra plan requests still cost $0.
- Models: every config write that moves a configured model to another billing route now writes a "Billing route changed" line to the log, for example an `agents.update` model change that moves an agent from a plan sign-in to a metered API key. Before, only `config.set`, `config.patch` and `config.apply` reported it. Changes that only touch saved credentials or per-agent auth order are still not compared. (#197368)
- Google: with only a Google AI Ultra plan sign-in, `openclaw models list`, the Control UI model picker and `/model` show models outside the plan as needing a Gemini API key instead of available, and OpenClaw no longer sends them with the plan sign-in. With both a plan and a Gemini API key, routing is unchanged. A model ref with a thinking-level suffix, such as `google/gemini-4-neon-medium`, now fails before the request and names the base model and thinking setting to use instead.
- Memory: with no embedding provider configured, an OpenAI endpoint that has no embeddings route (404, 405, or 501) is asked once, remembered, and searched by keyword afterwards, also in later processes; later searches keep their keyword results instead of pausing. `openclaw memory status` names the refusal and the setting to change.
- Control UI: keep automation editor actions flush with the scroll area's bottom, including on narrow screens and when editing job scratch. (#172176) Thanks @brandon-julio-t!
