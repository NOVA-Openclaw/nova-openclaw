import { normalizeOptionalString } from "@openclaw/normalization-core/string-coerce";
import type { ChatType } from "../../channels/chat-type.js";
import type { SessionEntry } from "../../config/sessions/types.js";
import type { OpenClawConfig } from "../../config/types.openclaw.js";
import { makeBootstrapWarn, resolveBootstrapContextForRun } from "../bootstrap-files.js";

export type CompactionBootstrapContext = Awaited<ReturnType<typeof resolveBootstrapContextForRun>>;

export type CompactionBootstrapParams = {
  config?: OpenClawConfig;
  sessionKey?: string;
  sessionId?: string;
  chatType?: ChatType;
  /** Resolved workspace for the compacted run. */
  workspaceDir: string;
  /** Compacted session agent id. */
  agentId: string;
  /** Compacted session entry; its label reaches the hook as sessionLabel. */
  sessionEntry: SessionEntry | undefined;
  /** Resolved primary model for the compaction run; absent when none resolved. */
  model?: string;
  /** Provider owning the resolved model (contextConfigProvider-compatible). */
  provider?: string;
  /** Warning-sink label (session key or id) for truncation warnings. */
  warnSessionLabel: string;
  warn?: (message: string) => void;
};

/**
 * Resolves the bootstrap context for an overflow-compaction re-bootstrap
 * (nova-openclaw#268 parity with the ordinary-turn call sites).
 *
 * Extracted from prepared-compaction-runtime.ts so the compaction bootstrap
 * inputs stay cohesive and unit-testable. Parity fields: the session
 * entry's label (`sessionLabel`, focus-domain labels per nova-mind#850)
 * and the resolved primary model (`model`, `modelProvider`, model-aware
 * sizing per nova-mind#767/#795/#854) are attached exactly like
 * commands-system-prompt.ts and cli-runner/bootstrap-context-run.ts, so an
 * overflowing session re-bootstraps the same hook context a normal turn
 * does. Optional-field contract: with no resolved model BOTH model fields
 * stay absent — a provider without a model id is not a sizing input.
 */
export async function resolveCompactionBootstrapContext(
  params: CompactionBootstrapParams,
): Promise<CompactionBootstrapContext> {
  const { sessionEntry, provider, warnSessionLabel, warn, workspaceDir, ...rest } = params;
  // Optional-field contract (nova-openclaw#268): with no resolved model
  // (or a whitespace-only one), BOTH model fields stay absent — a provider
  // without a model id is not a sizing input.
  const model = normalizeOptionalString(params.model) ?? undefined;
  return resolveBootstrapContextForRun({
    ...rest,
    workspaceDir,
    sessionLabel: sessionEntry?.label,
    model,
    modelProvider: model ? provider : undefined,
    warn: makeBootstrapWarn({
      sessionLabel: warnSessionLabel,
      workspaceDir,
      warn,
    }),
  });
}
