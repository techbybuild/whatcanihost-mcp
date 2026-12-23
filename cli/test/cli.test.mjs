import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

const bin = fileURLToPath(new URL("../bin/whatcanihost.mjs", import.meta.url));
function run(args, data, status = 200) {
  const mock = `globalThis.fetch=async url=>Response.json({url:String(url),...${JSON.stringify(data)}},{status:${status}})`;
  return spawnSync(process.execPath, ["--import", `data:text/javascript,${encodeURIComponent(mock)}`, bin, ...args], {
    encoding: "utf8",
  });
}
test("maps filters and stack slugs to REST parameters", () => {
  const result = run(["search", "photo library", "--max-ram-gb", "4", "--json"], {});
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).url, "https://whatcanihost.com/api/v1/apps?q=photo+library&max_ram_gb=4");
  const stack = run(["size", "linkding", "freshrss", "--files-gb", "50", "--json"], {});
  assert.equal(
    JSON.parse(stack.stdout).url,
    "https://whatcanihost.com/api/v1/stack?apps=linkding%2Cfreshrss&files_gb=50",
  );
});
test("distinguishes missing requirements from missing offers", () => {
  const result = run(["plans", "custom"], {
    apps: ["custom"],
    server: null,
    needs_input: ["custom"],
    files_gb: 0,
    plans: [],
  });
  assert.match(result.stdout, /Enter requirements in the planner for custom/);
  assert.doesNotMatch(result.stdout, /No verified offer/);
});
test("invalid options and HTTP failures stay on stderr", () => {
  for (const result of [
    run(["costs", "--limit", "1"], {}),
    run(["app", "none"], { detail: "Unknown app" }, 404),
    run(["plans"], {}),
  ]) {
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.ok(result.stderr);
  }
});
test("shows full prepaid invoices", () => {
  const server = { vcpu: 4, ram_gb: 8, disk_gb: 117 };
  const result = run(["plans", "immich"], {
    apps: ["immich"],
    files_gb: 0,
    server,
    needs_input: [],
    plans: [
      {
        ...server,
        term_months: 36,
        usd_month: 9.99,
        first_invoice_estimated: true,
        first_invoice_usd: 359.64,
        total_committed_usd: 359.64,
        paid_through_months: 36,
      },
    ],
  });
  assert.match(result.stdout, /Estimated first invoice US\$359.64 · Total committed US\$359.64 for 36 months/);
});
