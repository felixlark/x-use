import assert from "node:assert/strict";
import { test } from "node:test";
import { XUseError } from "../src/errors.js";
import { XurlMcpClient } from "../src/xmcp-client.js";

const rateLimitedBody = {
  detail: "Rate limit exceeded: the per-user limit of 1000 requests per 24 hours for this tool has been reached (0 requests remaining), so this call was not run.",
  limit: 1000,
  limit_scope: "user",
  limit_window: "24h",
  remaining: 0,
  reset: 1796633700,
  retry_after: 3545,
  status: 429,
  title: "Too Many Requests",
  type: "about:blank",
};

function errorResult(body) {
  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(body) }],
  };
}

function successResult(body = { data: { id: "1" } }) {
  return {
    isError: false,
    content: [{ type: "text", text: JSON.stringify(body) }],
  };
}

function clientWithResults(results) {
  let calls = 0;
  const xmcp = new XurlMcpClient({
    env: {},
    clientFactory: () => ({
      connect: async () => {},
      close: async () => {},
      callTool: async () => {
        const result = results[Math.min(calls, results.length - 1)];
        calls += 1;
        return typeof result === "function" ? result() : result;
      },
    }),
  });
  return { xmcp, calls: () => calls };
}

function deferred() {
  let resolve;
  const promise = new Promise((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

async function waitFor(predicate, timeoutMs = 1000) {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error("timed out waiting for test condition");
    }
    await new Promise((resolve) => setTimeout(resolve, 1));
  }
}

test("official 429 payload is visible and blocks upstream retries until reset", async () => {
  const resetAtMs = 1796633700 * 1000;
  let now = resetAtMs - 3605 * 1000;
  const { xmcp, calls } = clientWithResults([
    errorResult(rateLimitedBody),
    successResult(),
  ]);
  xmcp.now = () => now;
  xmcp.quota.now = () => now;

  await assert.rejects(
    xmcp.callTool("get_chat_message_requests", { inbox: "low_quality" }),
    (error) => {
      assert.equal(error.code, "rate_limited");
      assert.equal(error.retryable, true);
      assert.equal(error.httpStatus, 429);
      assert.deepEqual(error.rateLimit, {
        tool: "get_chat_message_requests",
        limit: 1000,
        limit_scope: "user",
        limit_window: "24h",
        remaining: 0,
        reset_at: "2026-12-07T08:55:00.000Z",
        retry_after_seconds: 3545,
        request_sent: true,
      });
      return true;
    },
  );
  assert.equal(calls(), 1);

  await assert.rejects(
    xmcp.callTool("get_chat_message_requests", { inbox: "low_quality" }),
    (error) => (
      error.code === "rate_limited"
      && error.rateLimit.request_sent === false
      && error.details.request_sent === false
      && error.details.rate_limit_source === "upstream_429"
    ),
  );
  assert.equal(calls(), 1);

  const blocked = xmcp.quotaStatus().tracked_tools[0];
  assert.equal(blocked.tool, "get_chat_message_requests");
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.remaining, 0);
  assert.equal(blocked.limit, 1000);

  now = resetAtMs;
  assert.deepEqual(
    await xmcp.callTool("get_chat_message_requests", { inbox: "low_quality" }),
    { data: { id: "1" } },
  );
  assert.equal(calls(), 2);
  assert.equal(xmcp.quotaStatus().tracked_tools[0].blocked, false);
  assert.equal(xmcp.quotaStatus().tracked_tools[0].remaining, 999);
});

test("a late success from an older request cannot clear a newer 429 reset", async () => {
  const now = 1796630100000;
  const reset = Math.floor(now / 1000) + 3600;
  const firstGate = deferred();
  let upstreamCalls = 0;
  const xmcp = new XurlMcpClient({
    env: {},
    now: () => now,
    clientFactory: () => ({
      connect: async () => {},
      close: async () => {},
      callTool: async () => {
        upstreamCalls += 1;
        if (upstreamCalls === 1) {
          return firstGate.promise;
        }
        if (upstreamCalls === 2) {
          return errorResult({
            status: 429,
            title: "Too Many Requests",
            reset,
            retry_after: 3600,
          });
        }
        return successResult({ data: { id: "after-reset" } });
      },
    }),
  });

  const first = xmcp.callTool("get_chat_message_requests", {});
  await waitFor(() => upstreamCalls === 1);
  const second = xmcp.callTool("get_chat_message_requests", {});
  await assert.rejects(second, (error) => error.code === "rate_limited");

  firstGate.resolve(successResult({ data: { id: "older" } }));
  assert.deepEqual(await first, { data: { id: "older" } });
  assert.equal(upstreamCalls, 2);
  assert.equal(xmcp.quotaStatus().tracked_tools[0].blocked, true);

  await assert.rejects(
    xmcp.callTool("get_chat_message_requests", {}),
    (error) => error.code === "rate_limited" && error.rateLimit.request_sent === false,
  );
  assert.equal(upstreamCalls, 2);

  xmcp.now = () => (reset + 1) * 1000;
  xmcp.quota.now = xmcp.now;
  assert.deepEqual(
    await xmcp.callTool("get_chat_message_requests", {}),
    { data: { id: "after-reset" } },
  );
  assert.equal(upstreamCalls, 3);
});

test("reset epoch takes priority over retry-after, which remains informational", async () => {
  const resetAtMs = 1796633700 * 1000;
  const now = resetAtMs - 60 * 1000;
  const { xmcp } = clientWithResults([errorResult(rateLimitedBody)]);
  xmcp.now = () => now;
  xmcp.quota.now = () => now;

  await assert.rejects(
    xmcp.callTool("get_chat_message_requests", {}),
    (error) => (
      error.rateLimit.reset_at === "2026-12-07T08:55:00.000Z"
      && error.rateLimit.retry_after_seconds === 3545
    ),
  );

  const state = xmcp.quota.tools.get("get_chat_message_requests");
  assert.equal(state.resetAtMs, resetAtMs);
});

test("per-tool budget rejects before consumption when the observed limit is reached", async () => {
  const now = 1796630100000;
  const reset = Math.floor(now / 1000) + 3600;
  const synthetic = {
    ...rateLimitedBody,
    detail: "Rate limit exceeded for the current test window.",
    limit: 2,
    reset,
    retry_after: 3600,
  };
  const { xmcp, calls } = clientWithResults([
    errorResult(synthetic),
    successResult({ data: { id: "1" } }),
    successResult({ data: { id: "2" } }),
  ]);
  let clock = now;
  xmcp.now = () => clock;
  xmcp.quota.now = () => clock;

  await assert.rejects(xmcp.callTool("get_users_mentions", {}), (error) => error.code === "rate_limited");
  clock = (reset + 1) * 1000;
  assert.deepEqual(await xmcp.callTool("get_users_mentions", {}), { data: { id: "1" } });
  assert.deepEqual(await xmcp.callTool("get_users_mentions", {}), { data: { id: "2" } });
  assert.equal(calls(), 3);

  await assert.rejects(
    xmcp.callTool("get_users_mentions", {}),
    (error) => (
      error.code === "rate_limited"
      && error.rateLimit.request_sent === false
      && error.details.rate_limit_source === "client_budget"
      && error.rateLimit.reset_at === new Date((reset + 24 * 60 * 60) * 1000).toISOString()
    ),
  );
  assert.equal(calls(), 3);
});

test("quota reservation is atomic across the async connect and call interval", async () => {
  const now = 1796630100000;
  const reset = Math.floor(now / 1000) + 3600;
  const started = deferred();
  const release = deferred();
  let upstreamCalls = 0;
  let active = 0;
  const xmcp = new XurlMcpClient({
    env: {},
    now: () => now,
    clientFactory: () => ({
      connect: async () => {},
      close: async () => {},
      callTool: async () => {
        upstreamCalls += 1;
        if (upstreamCalls === 1) {
          return errorResult({
            status: 429,
            title: "Too Many Requests",
            limit: 2,
            limit_window: "24h",
            reset,
            retry_after: 3600,
          });
        }
        active += 1;
        if (active === 2) {
          started.resolve();
        }
        await release.promise;
        active -= 1;
        return successResult({ data: { id: `call-${upstreamCalls}` } });
      },
    }),
  });

  await assert.rejects(xmcp.callTool("get_users_mentions", {}), (error) => error.code === "rate_limited");
  xmcp.now = () => (reset + 1) * 1000;
  xmcp.quota.now = xmcp.now;

  const first = xmcp.callTool("get_users_mentions", {});
  const second = xmcp.callTool("get_users_mentions", {});
  await started.promise;
  assert.equal(upstreamCalls, 3);
  assert.equal(xmcp.quotaStatus().tracked_tools[0].blocked, true);

  await assert.rejects(
    xmcp.callTool("get_users_mentions", {}),
    (error) => (
      error.code === "rate_limited"
      && error.details.rate_limit_source === "client_budget"
      && error.rateLimit.request_sent === false
    ),
  );
  assert.equal(upstreamCalls, 3);

  release.resolve();
  await Promise.all([first, second]);
});

test("rate-limit fields survive the public error envelope without internal state", () => {
  const error = new XUseError("rate_limited", "wait", {
    rateLimit: {
      tool: "get_chat_message_requests",
      limit: 1000,
      remaining: 0,
      reset_at: "2026-12-07T08:55:00.000Z",
      retry_after_seconds: 3545,
      request_sent: true,
    },
    rateLimitState: { internal: true },
  });
  const serialized = error.toJSON();
  assert.equal(serialized.code, "rate_limited");
  assert.equal(serialized.rate_limit.reset_at, "2026-12-07T08:55:00.000Z");
  assert.equal("rateLimitState" in serialized, false);
  assert.equal("internal" in serialized.rate_limit, false);
});
