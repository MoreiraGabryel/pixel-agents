import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createAgentState } from '../src/agentState.js';
import { AgentStateStore } from '../src/agentStateStore.js';
import { EXTERNAL_STALE_CHECK_INTERVAL_MS } from '../src/constants.js';
import { setAgentRemovalCallback, startStaleExternalAgentCheck } from '../src/fileWatcher.js';

describe('startStaleExternalAgentCheck', () => {
  let store: AgentStateStore;
  let timer: ReturnType<typeof setInterval>;
  const removed = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    store = new AgentStateStore();
    removed.mockClear();
    setAgentRemovalCallback(removed);
  });

  afterEach(() => {
    clearInterval(timer);
    setAgentRemovalCallback(null);
    vi.useRealTimers();
  });

  function add(id: number, extra: { hooksOnly?: boolean }) {
    store.set(
      id,
      createAgentState({
        id,
        sessionId: `s${id}`,
        isExternal: true,
        projectDir: '/nowhere',
        jsonlFile: `/nowhere/missing-${id}.jsonl`,
        ...extra,
      }),
    );
  }

  it('removes an external agent whose transcript file is gone', () => {
    add(1, {});
    timer = startStaleExternalAgentCheck(store, new Set(), { current: false });
    vi.advanceTimersByTime(EXTERNAL_STALE_CHECK_INTERVAL_MS);
    expect(removed).toHaveBeenCalledWith(1);
  });

  it('keeps a hooks-only agent: it has no transcript to stat', () => {
    add(2, { hooksOnly: true });
    timer = startStaleExternalAgentCheck(store, new Set(), { current: false });
    vi.advanceTimersByTime(EXTERNAL_STALE_CHECK_INTERVAL_MS * 2);
    expect(removed).not.toHaveBeenCalled();
  });
});
