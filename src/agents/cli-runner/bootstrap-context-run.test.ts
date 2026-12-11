import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionEntry } from "../../config/sessions/types.js";
import { resolveCliRunnerBootstrapContext } from "./bootstrap-context-run.js";

const { resolveBootstrapContextForRunMock, makeBootstrapWarnMock } = vi.hoisted(() => ({
  resolveBootstrapContextForRunMock: vi.fn(
    async (_params: unknown): Promise<{ bootstrapFiles: unknown[]; contextFiles: unknown[] }> => ({
      bootstrapFiles: [],
      contextFiles: [],
    }),
  ),
  makeBootstrapWarnMock: vi.fn((params: { warn?: (message: string) => void }) => params.warn),
}));

// mock-isolation: reason — the sibling only forwards params to resolveBootstrapContextForRun/makeBootstrapWarn; a real bootstrap-files.js import touches the filesystem on import (workspace scan), so the mock isolates the tests from real workspace state.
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
    run: {
      config: {},
      sessionKey: "agent:main:subagent:9f8e7d6c-1111-4222-8333-444455556666",
      sessionEntry: undefined,
      model: "claude-fable-5",
      modelProvider: "anthropic",
      provider: "anthropic",
    },
    workspaceDir: "/tmp/workspace",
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
      run: { ...baseParams().run, sessionEntry: makeSessionEntry("Focus[Quality Assurance]") },
    });

    expect(resolveBootstrapContextForRunMock).toHaveBeenCalledOnce();
    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      sessionLabel: "Focus[Quality Assurance]",
    });
  });

  it("TC-268-LABEL-02 (cli-runner call site): sessionLabel stays undefined for unlabeled sessions", async () => {
    await resolveCliRunnerBootstrapContext({
      ...baseParams(),
      run: { ...baseParams().run, sessionEntry: makeSessionEntry() },
    });

    const call = vi.mocked(resolveBootstrapContextForRunMock).mock
      .calls[0]?.[0] as unknown as Record<string, unknown>;
    expect(call.sessionLabel).toBeUndefined();
    expect(call.sessionLabel).not.toBe("");
  });

  it("TC-268-MODEL-01 (cli-runner call site): forwards the resolved primary model and provider", async () => {
    await resolveCliRunnerBootstrapContext(baseParams());

    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      model: "claude-fable-5",
      modelProvider: "anthropic",
    });
  });

  it("TC-268-MODEL-02 (cli-runner call site): model stays undefined when no model is resolved", async () => {
    await resolveCliRunnerBootstrapContext({
      ...baseParams(),
      run: { ...baseParams().run, model: undefined, modelProvider: undefined },
    });

    const call = vi.mocked(resolveBootstrapContextForRunMock).mock
      .calls[0]?.[0] as unknown as Record<string, unknown>;
    expect(call.model).toBeUndefined();
    expect(call.modelProvider).toBeUndefined();
    expect(call.model).not.toBe("");
  });

  it("TC-268-MODEL-02: modelProvider falls back to the backend provider before going absent", async () => {
    await resolveCliRunnerBootstrapContext({
      ...baseParams(),
      run: {
        ...baseParams().run,
        modelProvider: undefined,
        provider: "anthropic",
      },
    });

    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      model: "claude-fable-5",
      modelProvider: "anthropic",
    });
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
