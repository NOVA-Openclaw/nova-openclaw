import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionEntry } from "../../config/sessions/types.js";
import { resolveCompactionBootstrapContext } from "./compaction-bootstrap-context.js";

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
    agentId: "main",
    config: {},
    sessionKey: "agent:main:subagent:9f8e7d6c-1111-4222-8333-444455556666",
    sessionId: "session-1",
    workspaceDir: "/tmp/workspace",
    sessionEntry: undefined as SessionEntry | undefined,
    model: "claude-fable-5",
    provider: "anthropic",
    warnSessionLabel: "agent:main:subagent:9f8e7d6c",
    warn: (message: string) => message,
  };
}

describe("resolveCompactionBootstrapContext (nova-openclaw#268 compaction parity)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("TC-268-LABEL-01 (compaction): forwards the session entry's label as sessionLabel", async () => {
    await resolveCompactionBootstrapContext({
      ...baseParams(),
      sessionEntry: makeSessionEntry("Focus[Quality Assurance]"),
    });

    expect(resolveBootstrapContextForRunMock).toHaveBeenCalledOnce();
    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      sessionLabel: "Focus[Quality Assurance]",
    });
  });

  it("TC-268-LABEL-02 (compaction): sessionLabel stays undefined for unlabeled sessions", async () => {
    await resolveCompactionBootstrapContext({
      ...baseParams(),
      sessionEntry: makeSessionEntry(),
    });

    const call = vi.mocked(resolveBootstrapContextForRunMock).mock
      .calls[0]?.[0] as unknown as Record<string, unknown>;
    expect(call.sessionLabel).toBeUndefined();
    expect(call.sessionLabel).not.toBe("");
  });

  it("TC-268-MODEL-01 (compaction): forwards the resolved primary model and its provider", async () => {
    await resolveCompactionBootstrapContext(baseParams());

    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      model: "claude-fable-5",
      modelProvider: "anthropic",
    });
  });

  it("TC-268-MODEL-02 (compaction): no resolved model leaves BOTH model fields absent (not placeholders)", async () => {
    await resolveCompactionBootstrapContext({
      ...baseParams(),
      model: undefined,
      // A provider remains in scope, but a provider without a model id is
      // not a sizing input — it must NOT leak into the hook context.
      provider: "anthropic",
    });

    const call = vi.mocked(resolveBootstrapContextForRunMock).mock
      .calls[0]?.[0] as unknown as Record<string, unknown>;
    expect(call.model).toBeUndefined();
    expect(call.modelProvider).toBeUndefined();
    expect(call.model).not.toBe("");
    expect(call.modelProvider).not.toBe("anthropic");
  });

  it("TC-268-MODEL-02 (compaction): an empty/whitespace model is treated as absent", async () => {
    await resolveCompactionBootstrapContext({
      ...baseParams(),
      model: "   ",
    });

    const call = vi.mocked(resolveBootstrapContextForRunMock).mock
      .calls[0]?.[0] as unknown as Record<string, unknown>;
    expect(call.model).not.toBe("   ");
  });

  it("wraps the raw warn callback through makeBootstrapWarn with the warning-sink label", async () => {
    const warn = vi.fn();
    await resolveCompactionBootstrapContext({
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

  it("passes through the compaction run identity (sessionKey/sessionId/chatType/agent workspace)", async () => {
    await resolveCompactionBootstrapContext(baseParams());

    expect(vi.mocked(resolveBootstrapContextForRunMock).mock.calls[0]?.[0]).toMatchObject({
      sessionKey: "agent:main:subagent:9f8e7d6c-1111-4222-8333-444455556666",
      sessionId: "session-1",
      workspaceDir: "/tmp/workspace",
      config: {},
    });
  });
});
