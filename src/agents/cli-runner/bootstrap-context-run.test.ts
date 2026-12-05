import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionEntry } from "../../config/sessions/types.js";
import { resolveCliRunnerBootstrapContext } from "./bootstrap-context-run.js";

const { resolveBootstrapContextForRunMock, makeBootstrapWarnMock } = vi.hoisted(() => ({
  resolveBootstrapContextForRunMock: vi.fn(async () => ({
    bootstrapFiles: [],
    contextFiles: [],
  })),
  makeBootstrapWarnMock: vi.fn((params: { warn?: (message: string) => void }) => params.warn),
}));

vi.mock("../bootstrap-files.js", () => ({
  makeBootstrapWarn: makeBootstrapWarnMock,
  resolveBootstrapContextForRun: resolveBootstrapContextForRunMock,
}));

function makeSessionEntry(label?: string): SessionEntry {
  return {
    sessionId: "session-1",
    updatedAt: Date.now(),
    ...(label ? { label } : {}),
  } as unknown as SessionEntry;
}

function baseParams() {
  return {
    workspaceDir: "/tmp/workspace",
    config: {},
    sessionKey: "agent:main:subagent:9f8e7d6c-1111-4222-8333-444455556666",
    sessionEntry: undefined,
    warnSessionLabel: "agent:main:subagent:9f8e7d6c",
    warn: (message: string) => message,
  };
}

describe("resolveCliRunnerBootstrapContext (nova-openclaw#268)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("TC-268-LABEL-01 (cli-runner call site): forwards the session entry's label as sessionLabel", async () => {
    await resolveCliRunnerBootstrapContext({
      ...baseParams(),
      sessionEntry: makeSessionEntry("Focus[Quality Assurance]"),
    });

    expect(resolveBootstrapContextForRunMock).toHaveBeenCalledOnce();
    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      sessionLabel: "Focus[Quality Assurance]",
    });
  });

  it("TC-268-LABEL-02 (cli-runner call site): sessionLabel stays undefined for unlabeled sessions", async () => {
    await resolveCliRunnerBootstrapContext({
      ...baseParams(),
      sessionEntry: makeSessionEntry(),
    });

    const call = vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0] as Record<
      string,
      unknown
    >;
    expect(call.sessionLabel).toBeUndefined();
    expect(call.sessionLabel).not.toBe("");
  });

  it("wraps the raw warn callback through makeBootstrapWarn with the warning-sink label", async () => {
    const warn = vi.fn();
    await resolveCliRunnerBootstrapContext({
      ...baseParams(),
      warn,
    });

    expect(makeBootstrapWarnMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionLabel: "agent:main:subagent:9f8e7d6c",
        workspaceDir: "/tmp/workspace",
        warn,
      }),
    );
  });
});
