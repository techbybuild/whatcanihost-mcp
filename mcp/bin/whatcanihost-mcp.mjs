#!/usr/bin/env node

import { createInterface } from "node:readline";

const endpoint = "https://whatcanihost.com/mcp";
const input = createInterface({ crlfDelay: Infinity, input: process.stdin });
let protocolVersion;

function write(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

async function forward(line) {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }

  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0") {
    write({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } });
    return;
  }

  const expectsResponse = typeof message.method === "string" && Object.hasOwn(message, "id");

  try {
    const headers = { Accept: "application/json, text/event-stream", "Content-Type": "application/json" };
    if (protocolVersion && message.method !== "initialize") headers["MCP-Protocol-Version"] = protocolVersion;
    const response = await fetch(endpoint, {
      body: line,
      headers,
      method: "POST",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const retryAfter = response.headers.get("retry-after");
      throw new Error(`HTTP ${response.status}${retryAfter ? ` (Retry-After: ${retryAfter})` : ""}`);
    }
    if (!expectsResponse) return;

    const result = await response.json();
    if (result?.jsonrpc !== "2.0" || result.id !== message.id || !("result" in result || "error" in result)) {
      throw new Error("Invalid JSON-RPC response");
    }
    if (message.method === "initialize") protocolVersion = result.result?.protocolVersion;
    write(result);
  } catch (error) {
    const description = `What Can I Host MCP: ${error.message}`;
    if (expectsResponse) {
      write({ jsonrpc: "2.0", id: message.id, error: { code: -32000, message: description } });
    } else {
      process.stderr.write(`${description}\n`);
    }
  }
}

input.on("line", (line) => {
  if (line.trim()) void forward(line);
});
