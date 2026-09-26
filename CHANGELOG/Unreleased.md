## Unreleased

### NOVA Fork

- Rebuilt the fork on upstream `v2026.9.6` and re-applied the three surviving fork patches that upstream does not carry: the `extensions/agent-identity-env/` plugin (`OPENCLAW_AGENT_ID`/`CLAWDBOT_AGENT_ID`/`OPENCLAW_SESSION_KEY` injection via the `resolve_exec_env` hook, replacing the old core-file patch whose target `src/agents/bash-tools.exec.ts` no longer exists), provider-refusal-triggers-model-fallback classification (`refusal` failover reason across `src/agents/failover/*`, `packages/ai/src/providers/*`, and `packages/gateway-protocol/src/failover-reasons.ts`), and synthetic `db:`/`fallback:` bootstrap path identifier preservation in `sanitizeBootstrapFiles` (`src/agents/bootstrap-files.ts`). Also re-applied the xurl `SKILL.md` media-upload-defaults warning. (Re-removal of the bundled `himalaya` skill, also on the patch audit's still-needed list, remains outstanding as of this rebuild — see step 9 doc audit.) Full patch audit, classification rationale, and staging/QA validation: (#212).

### Changes

- Setup: `openclaw setup --baseline` no longer writes the starter workspace files (`AGENTS.md`, `SOUL.md`, `IDENTITY.md`, `USER.md`, `BOOTSTRAP.md`) or runs `git init`; the agent's first conversation creates them. Scripts that edit the generated templates right after baseline setup should ship their own files instead; the first conversation keeps existing files.

### Fixes

- Control UI: keep automation editor actions flush with the scroll area's bottom, including on narrow screens and when editing job scratch. (#172176) Thanks @brandon-julio-t!
