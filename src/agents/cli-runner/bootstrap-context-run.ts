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

type CliRunnerBootstrapContextParams = {
  workspaceDir: string;
  executionWorkspaceDir?: string;
  config?: OpenClawConfig;
  sessionKey?: string;
  sessionId?: string;
  bootstrapUserProfileId?: string;
  chatType?: ChatType;
  agentId?: string;
  contextMode?: BootstrapContextMode;
  runKind?: BootstrapContextRunKind;
  /** Session entry of the run; its label reaches the hook as sessionLabel. */
  sessionEntry: SessionEntry | undefined;
  /** Warning-sink label (session key or id) for makeBootstrapWarn. */
  warnSessionLabel: string;
  warn?: (message: string) => void;
};

/**
 * Resolves the CLI runner's bootstrap context for one run.
 *
 * Extracted from prepare.ts so the bootstrap inputs stay cohesive while
 * prepare.ts holds its line-cap ratchet. nova-openclaw#268: the session
 * entry's label is attached here as `sessionLabel`, letting the
 * agent:bootstrap hook observe the spawn label (focus-domain labels,
 * nova-mind#850) without internals lookups. The label is genuinely absent
 * when the entry carries none.
 */
export async function resolveCliRunnerBootstrapContext(
  params: CliRunnerBootstrapContextParams,
): Promise<CliRunnerBootstrapContext> {
  const {
    sessionEntry,
    warnSessionLabel,
    warn,
    workspaceDir,
    executionWorkspaceDir,
    config,
    sessionKey,
    sessionId,
    bootstrapUserProfileId,
    chatType,
    agentId,
    contextMode,
    runKind,
  } = params;
  return resolveBootstrapContextForRun({
    workspaceDir,
    executionWorkspaceDir,
    config,
    sessionKey,
    sessionId,
    bootstrapUserProfileId,
    chatType,
    agentId,
    sessionLabel: sessionEntry?.label,
    contextMode,
    runKind,
    warn: makeBootstrapWarn({
      sessionLabel: warnSessionLabel,
      workspaceDir,
      warn,
    }),
  });
}
