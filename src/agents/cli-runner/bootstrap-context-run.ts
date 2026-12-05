import type { ChatType } from "../../channels/chat-type.js";
import type { SessionEntry } from "../../config/sessions/types.js";
import type { OpenClawConfig } from "../../config/types.openclaw.js";
import {
  makeBootstrapWarn,
  resolveBootstrapContextForRun,
  type BootstrapContextMode,
} from "../bootstrap-files.js";
import type { BootstrapContextRunKind } from "../bootstrap-mode.js";

export type CliRunnerBootstrapContext = Awaited<ReturnType<typeof resolveBootstrapContextForRun>>;

type CliRunnerBootstrapRunParams = {
  config?: OpenClawConfig;
  sessionKey?: string;
  sessionId?: string;
  bootstrapUserProfileId?: string;
  contextMode?: BootstrapContextMode;
  runKind?: BootstrapContextRunKind;
  sessionEntry?: SessionEntry | undefined;
  /** Resolved primary model for the run; absent when none resolved. */
  model?: string;
  modelProvider?: string;
  provider?: string;
};

type CliRunnerBootstrapContextParams = {
  run: CliRunnerBootstrapRunParams;
  workspaceDir: string;
  executionWorkspaceDir?: string;
  chatType?: ChatType;
  agentId?: string;
  /** Warning-sink label (session key or id) for makeBootstrapWarn. */
  warnSessionLabel: string;
  warn?: (message: string) => void;
};

/**
 * Resolves the CLI runner's bootstrap context for one run.
 *
 * Extracted from prepare.ts so the bootstrap inputs stay cohesive while
 * prepare.ts holds its line-cap ratchet. nova-openclaw#268: the session
 * entry's label and the run's resolved primary model are attached here
 * (`sessionLabel`, `model`, `modelProvider`), letting the agent:bootstrap
 * hook observe the spawn label (focus-domain labels, nova-mind#850) and
 * size its output (nova-mind#767/#795/#854) without internals lookups.
 * Both are genuinely absent when unset.
 */
export async function resolveCliRunnerBootstrapContext(
  params: CliRunnerBootstrapContextParams,
): Promise<CliRunnerBootstrapContext> {
  const { run } = params;
  return resolveBootstrapContextForRun({
    workspaceDir: params.workspaceDir,
    executionWorkspaceDir: params.executionWorkspaceDir,
    config: run.config,
    sessionKey: run.sessionKey,
    sessionId: run.sessionId,
    bootstrapUserProfileId: run.bootstrapUserProfileId,
    chatType: params.chatType,
    agentId: params.agentId,
    sessionLabel: run.sessionEntry?.label,
    // Optional-field contract: with no resolved model, BOTH fields stay
    // absent — a provider without a model id is not a sizing input.
    model: run.model,
    modelProvider: run.model ? (run.modelProvider ?? run.provider) : undefined,
    contextMode: run.contextMode,
    runKind: run.runKind,
    warn: makeBootstrapWarn({
      sessionLabel: params.warnSessionLabel,
      workspaceDir: params.workspaceDir,
      warn: params.warn,
    }),
  });
}
