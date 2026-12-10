import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createXUseServer } from "../src/server.js";
import { XurlMcpClient } from "../src/xmcp-client.js";

let client;
let transport;
let server;
const calls = [];

const upstream = {
  async listTools() {
    return {
      tools: [
        { name: "get_users_mentions", description: "mentions", inputSchema: { type: "object" } },
        { name: "get_chat_conversations", description: "chats", inputSchema: { type: "object" } },
      ],
    };
  },
  async callTool(name, args) {
    calls.push({ name, args });
    if (name === "get_users_mentions") {
      return { data: [{ id: "post-1" }], meta: { result_count: 1 } };
    }
    if (name === "get_chat_conversations") {
      return { data: [{ id: "123-456", type: "direct" }], meta: { result_count: 1 } };
    }
    throw new Error("unexpected");
  },
};

before(async () => {
  const fakeXurl = {
    config: () => ({ app: "xurl", user: "example_user" }),
    version: async () => "xurl 1.3.4",
    authStatus: async () => "▸ xurl\n      oauth2: example_user\n",
    chatKeyStatus: async () => "local keys: none\nregistered: 0 key(s) on account",
    request: async () => ({ data: {} }),
  };
  server = createXUseServer({ client: fakeXurl, xmcp: upstream });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  transport = clientTransport;
  await server.connect(serverTransport);
  client = new Client({ name: "xmcp-integration-test", version: "1.0.0" });
  await client.connect(clientTransport);
});

after(async () => {
  await client?.close();
  await server?.close();
});

function parse(result) {
  return JSON.parse(result.content.find((item) => item.type === "text").text);
}

test("x_mcp lists the official read-only tools", async () => {
  const result = await client.callTool({ name: "x_mcp", arguments: { list_tools: true } });
  const body = parse(result);
  assert.equal(result.isError, false);
  assert.deepEqual(body.data.map((tool) => tool.name), [
    "get_users_mentions",
    "get_chat_conversations",
  ]);
});

test("x_mcp calls public X and X Chat through the official XMCP", async () => {
  for (const [tool, args] of [
    ["get_users_mentions", { id: "10001", max_results: 5 }],
    ["get_chat_conversations", { max_results: 10 }],
  ]) {
    const result = await client.callTool({ name: "x_mcp", arguments: { tool, arguments: args } });
    const body = parse(result);
    assert.equal(result.isError, false);
    assert.equal(body.meta.upstream_tool, tool);
  }
  assert.deepEqual(calls, [
    { name: "get_users_mentions", args: { id: "10001", max_results: 5 } },
    { name: "get_chat_conversations", args: { max_results: 10 } },
  ]);
});

test("x_mcp rejects names outside the read-only allowlist", async () => {
  const result = await client.callTool({
    name: "x_mcp",
    arguments: { tool: "send_chat_message", arguments: {} },
  });
  const body = parse(result);
  assert.equal(result.isError, true);
  assert.equal(body.error.code, "invalid_request");
});

test("official XMCP client parses JSON and classifies upstream enrollment errors", async () => {
  const success = new XurlMcpClient({
    env: {},
    clientFactory: () => ({
      connect: async () => {},
      close: async () => {},
      callTool: async () => ({
        isError: false,
        content: [{ type: "text", text: '{"data":[{"id":"1"}],"meta":{"result_count":1}}' }],
      }),
    }),
  });
  assert.deepEqual(await success.callTool("get_users_mentions", { id: "1" }), {
    data: [{ id: "1" }],
    meta: { result_count: 1 },
  });

  let created = 0;
  let closes = 0;
  const blocked = new XurlMcpClient({
    env: {},
    clientFactory: () => {
      created += 1;
      return {
        connect: async () => {},
        close: async () => {
          closes += 1;
        },
        callTool: async () => ({
          isError: true,
          content: [{
            type: "text",
            text: '{"reason":"client-not-enrolled","title":"Client Forbidden"}',
          }],
        }),
      };
    },
  });
  await assert.rejects(
    blocked.callTool("get_users_public_keys", { ids: ["1"] }),
    (error) => error.code === "forbidden",
  );
  await assert.rejects(
    blocked.callTool("get_users_public_keys", { ids: ["1"] }),
    (error) => error.code === "forbidden",
  );
  assert.equal(created, 1);
  assert.equal(closes, 0);
  assert.notEqual(blocked.client, undefined);
});

test("x_mcp exposes quota reset and stops a repeated upstream request", async () => {
  const resetAtMs = 1796633700 * 1000;
  let now = resetAtMs - 3545 * 1000;
  let upstreamCalls = 0;
  let rateLimitedResult = true;
  const rateLimited = new XurlMcpClient({
    env: {},
    now: () => now,
    clientFactory: () => ({
      connect: async () => {},
      close: async () => {},
      callTool: async () => {
        upstreamCalls += 1;
        if (!rateLimitedResult) {
          return {
            isError: false,
            content: [{ type: "text", text: '{"data":{"ok":true}}' }],
          };
        }
        return {
          isError: true,
          content: [{
            type: "text",
            text: JSON.stringify({
              detail: "Rate limit exceeded",
              limit: 1000,
              limit_scope: "user",
              limit_window: "24h",
              remaining: 0,
              reset: 1796633700,
              retry_after: 3545,
              status: 429,
              title: "Too Many Requests",
              type: "about:blank",
            }),
          }],
        };
      },
    }),
  });
  const quotaServer = createXUseServer({
    client: {
      config: () => ({ app: "xurl", user: "example_user" }),
      version: async () => "xurl 1.3.4",
      authStatus: async () => "▸ xurl\n      oauth2: example_user\n",
      chatKeyStatus: async () => "local keys: none\nregistered: 0 key(s) on account",
      request: async () => ({ data: {} }),
    },
    xmcp: rateLimited,
  });
  const [quotaClientTransport, quotaServerTransport] = InMemoryTransport.createLinkedPair();
  await quotaServer.connect(quotaServerTransport);
  const quotaClient = new Client({ name: "xmcp-quota-test", version: "1.0.0" });
  await quotaClient.connect(quotaClientTransport);

  try {
    const first = await quotaClient.callTool({
      name: "x_mcp",
      arguments: { tool: "get_chat_message_requests", arguments: {} },
    });
    const firstBody = parse(first);
    assert.equal(first.isError, true);
    assert.equal(firstBody.error.code, "rate_limited");
    assert.equal(firstBody.error.retryable, true);
    assert.equal(firstBody.error.rate_limit.tool, "get_chat_message_requests");
    assert.equal(firstBody.error.rate_limit.reset_at, "2026-12-07T08:55:00.000Z");
    assert.equal(firstBody.error.rate_limit.request_sent, true);
    assert.equal(upstreamCalls, 1);

    const second = await quotaClient.callTool({
      name: "x_mcp",
      arguments: { tool: "get_chat_message_requests", arguments: {} },
    });
    const secondBody = parse(second);
    assert.equal(second.isError, true);
    assert.equal(secondBody.error.code, "rate_limited");
    assert.equal(secondBody.error.rate_limit.request_sent, false);
    assert.equal(secondBody.error.details.rate_limit_source, "upstream_429");
    assert.equal(upstreamCalls, 1);

    const status = await quotaClient.callTool({ name: "x_status", arguments: {} });
    const statusBody = parse(status);
    assert.equal(statusBody.data.rate_limits.client_budget.tracked_tools[0].blocked, true);

    now = resetAtMs;
    rateLimitedResult = false;
    const recovered = await quotaClient.callTool({
      name: "x_mcp",
      arguments: { tool: "get_chat_message_requests", arguments: {} },
    });
    const recoveredBody = parse(recovered);
    assert.equal(recovered.isError, false);
    assert.equal(recoveredBody.ok, true);
    assert.equal(recoveredBody.error, undefined);
    assert.equal(upstreamCalls, 2);
  } finally {
    await quotaClient.close();
    await quotaServer.close();
  }
});

test("failed tool discovery closes the cached client and the next call reconnects", async () => {
  let created = 0;
  let connects = 0;
  let closes = 0;
  let attempts = 0;
  const xmcp = new XurlMcpClient({
    env: {},
    clientFactory: () => {
      const id = ++created;
      return {
        connect: async () => {
          connects += 1;
        },
        close: async () => {
          closes += 1;
        },
        listTools: async () => {
          attempts += 1;
          if (id === 1) {
            throw new Error("MCP error -32001: xurl mcp: could not reach the MCP server (transport error)");
          }
          return { tools: [{ name: "get_users_me" }] };
        },
      };
    },
  });

  await assert.rejects(
    xmcp.listTools(),
    (error) => error.code === "unknown" && /transport error/.test(error.message),
  );
  assert.equal(xmcp.client, undefined);
  assert.equal(xmcp.transport, undefined);
  assert.equal(created, 1);
  assert.equal(connects, 1);
  assert.equal(closes, 1);
  assert.equal(attempts, 1);

  assert.deepEqual(await xmcp.listTools(), { tools: [{ name: "get_users_me" }] });
  assert.equal(created, 2);
  assert.equal(connects, 2);
  assert.equal(closes, 1);
  assert.equal(attempts, 2);
});

test("failed tool calls close the cached client and the next call reconnects", async () => {
  let created = 0;
  let connects = 0;
  let closes = 0;
  const xmcp = new XurlMcpClient({
    env: {},
    clientFactory: () => {
      const id = ++created;
      return {
        connect: async () => {
          connects += 1;
        },
        close: async () => {
          closes += 1;
        },
        callTool: async () => {
          if (id === 1) {
            throw new Error("MCP error -32001: xurl mcp: could not reach the MCP server (transport error)");
          }
          return {
            isError: false,
            content: [{ type: "text", text: '{"data":[{"id":"1"}],"meta":{"result_count":1}}' }],
          };
        },
      };
    },
  });

  await assert.rejects(
    xmcp.callTool("get_users_mentions", { id: "1" }),
    (error) => error.code === "unknown" && /transport error/.test(error.message),
  );
  assert.equal(xmcp.client, undefined);
  assert.equal(xmcp.transport, undefined);
  assert.equal(created, 1);
  assert.equal(connects, 1);
  assert.equal(closes, 1);

  assert.deepEqual(await xmcp.callTool("get_users_mentions", { id: "1" }), {
    data: [{ id: "1" }],
    meta: { result_count: 1 },
  });
  assert.equal(created, 2);
  assert.equal(connects, 2);
  assert.equal(closes, 1);
});

test("cleanup failures do not hide the transport failure or block reconnection", async () => {
  let created = 0;
  let closes = 0;
  let transportCloses = 0;
  let xmcp;
  xmcp = new XurlMcpClient({
    env: {},
    clientFactory: () => {
      const id = ++created;
      if (id === 1) {
        const close = xmcp.transport.close.bind(xmcp.transport);
        xmcp.transport.close = async () => {
          transportCloses += 1;
          await close();
        };
      }
      return {
        connect: async () => {},
        close: async () => {
          closes += 1;
          if (id === 1) {
            throw new Error("cleanup failed");
          }
        },
        listTools: async () => {
          if (id === 1) {
            throw new Error("MCP error -32001: xurl mcp: could not reach the MCP server (transport error)");
          }
          return { tools: [{ name: "get_users_me" }] };
        },
      };
    },
  });

  await assert.rejects(
    xmcp.listTools(),
    (error) => error.code === "unknown"
      && /transport error/.test(error.message)
      && !/cleanup failed/.test(error.message),
  );
  assert.equal(xmcp.client, undefined);
  assert.equal(xmcp.transport, undefined);
  assert.equal(created, 1);
  assert.equal(closes, 1);
  assert.equal(transportCloses, 1);

  assert.deepEqual(await xmcp.listTools(), { tools: [{ name: "get_users_me" }] });
  assert.equal(created, 2);
  assert.equal(closes, 1);
});
