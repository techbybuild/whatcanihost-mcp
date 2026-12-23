import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const bin = fileURLToPath(new URL("../bin/whatcanihost-mcp.mjs", import.meta.url));
function run(input, reply) {
  const mock = `globalThis.fetch=async (url,{body})=>{
    if(url!=="https://whatcanihost.com/mcp")throw Error("wrong endpoint");
    const {id}=JSON.parse(body);
    return id===undefined?new Response(null,{status:202}):${reply};
  }`;
  const child = spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(mock)}`, bin], {
    input,
    encoding: "utf8",
  });
  assert.equal(child.status, 0, child.stderr);
  return child.stdout
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
}
test("forwards messages and stays silent for notifications", () => {
  const replies = run(
    '{"jsonrpc":"2.0","method":"notifications/initialized"}\n{"jsonrpc":"2.0","method":"tools/list","id":0}\n',
    'Response.json({jsonrpc:"2.0",id,result:{tools:[]}})',
  );
  assert.deepEqual(replies, [{ jsonrpc: "2.0", id: 0, result: { tools: [] } }]);
});
test("rejects malformed input, mismatched IDs and rate limits", () => {
  const line = '{"jsonrpc":"2.0","method":"ping","id":"a"}\n';
  assert.equal(run("{", "null")[0].error.code, -32700);
  assert.equal(run(line, 'Response.json({jsonrpc:"2.0",id:9,result:{}})')[0].error.code, -32000);
  assert.match(
    run(line, 'new Response(null,{status:429,headers:{"retry-after":"5"}})')[0].error.message,
    /Retry-After: 5/,
  );
});
