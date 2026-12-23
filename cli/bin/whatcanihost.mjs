#!/usr/bin/env node
import { createRequire } from "node:module";
import { parseArgs, stripVTControlCharacters } from "node:util";

const { version } = createRequire(import.meta.url)("../package.json");
const help = `What Can I Host — self-hosting planner

Usage
  whatcanihost search [words] [--platform Docker] [--max-ram-gb N]
      [--max-vcpu N] [--max-disk-gb N] [--limit 1-25] [--offset N]
  whatcanihost app <slug>
  whatcanihost alternatives <service>
  whatcanihost size <slug> [more slugs...] [--files-gb N]
  whatcanihost plans <slug> [more slugs...] [--files-gb N]
  whatcanihost costs

Options
  --json           Print the complete response for scripts
  --files-gb N     Extra storage for the whole stack (0–100000 GB)
  --help, -h       Show this help
  --version, -v    Print the installed version

Examples
  whatcanihost search photos --max-ram-gb 4
  whatcanihost alternatives "Google Photos"
  whatcanihost plans linkding freshrss navidrome --files-gb 50 --json

https://whatcanihost.com/developers`;

function argumentsFor(argv) {
  const flags = ["platform", "max-ram-gb", "max-disk-gb", "max-vcpu", "limit", "offset", "files-gb"];
  const {
    values,
    positionals: [command, ...words],
  } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
      json: { type: "boolean" },
      ...Object.fromEntries(flags.map((f) => [f, { type: "string" }])),
    },
  });
  if (values.version) return { message: version };
  if (values.help || !argv.length || command === "help") return { message: help };
  const query = new URLSearchParams();
  let path = command;
  switch (command) {
    case "search":
      path = "apps";
      if (words.length) query.set("q", words.join(" "));
      break;
    case "app":
      if (words.length !== 1) throw Error("Provide one app slug, e.g. whatcanihost app immich");
      query.set("slug", words[0]);
      break;
    case "alternatives":
      if (!words.length) throw Error("Provide a service name, e.g. Google Photos");
      query.set("service", words.join(" "));
      break;
    case "size":
    case "plans":
      if (!words.length) throw Error("Provide at least one app slug. Use search to find slugs.");
      path = command === "size" ? "stack" : "plans";
      query.set("apps", words.join(","));
      break;
    case "costs":
      if (words.length) throw Error("costs takes no arguments.");
      break;
    default:
      throw Error("Unknown command. Run whatcanihost --help.");
  }
  for (const flag of flags) {
    if (values[flag] === undefined) continue;
    const valid = flag === "files-gb" ? ["size", "plans"].includes(command) : command === "search";
    if (!valid) throw Error(`--${flag} is not valid for ${command}.`);
    query.set(flag.replaceAll("-", "_"), values[flag]);
  }
  const url = new URL(`https://whatcanihost.com/api/v1/${path}`);
  url.search = query.toString();
  return { url, command, json: values.json };
}

const size = (s) => (s ? `${s.vcpu} vCPU · ${s.ram_gb} GB RAM · ${s.disk_gb} GB disk` : "Needs custom sizing");
const app = (a) => `${a.name} [${a.slug}]  ${size(a.server)}\n  ${a.summary}\n  ${a.url}`;
function offer(p) {
  if (!p) return "No verified offer";
  const term = p.term_months ? `${p.term_months}-month term` : "Term unknown";
  const invoice =
    p.first_invoice_usd == null || p.total_committed_usd == null
      ? "Invoice and commitment unavailable"
      : `${p.first_invoice_estimated ? "Estimated first invoice" : "First invoice"} US$${p.first_invoice_usd.toFixed(2)} · Total committed US$${p.total_committed_usd.toFixed(2)} for ${p.paid_through_months} months`;
  return `${p.provider} ${p.plan} · US$${p.usd_month.toFixed(2)}/mo · ${term} · checked ${p.checked_at?.slice(0, 10) ?? "date unavailable"}\n  ${invoice}\n  ${p.link}`;
}
const priceNote = "USD per month averaged over 24 months · VPS Scouter (https://vpsscouter.com/data) · CC BY 4.0";
function render(command, d) {
  switch (command) {
    case "app":
      return [
        app(d),
        d.sizing,
        d.note,
        d.benchmark &&
          `${d.benchmark.scope} Peak ${d.benchmark.peak_mib} MiB across ${d.benchmark.trials} trials (${d.benchmark.measured}).`,
        d.requirements?.context,
        d.requirements?.url,
        d.docs,
        d.repository,
        d.attribution,
      ];
    case "alternatives":
      return [d.service, d.check, ...d.apps.map(app), d.url, d.attribution];
    case "search":
      return [
        `${d.apps.length} of ${d.total} matches · estimates for individual servers`,
        ...d.apps.map(app),
        d.attribution,
      ];
    case "costs":
      return [
        ...d.rows.map((r) => `${r.apps.join(" + ")} · ${r.files_gb} GB files · ${size(r)}\n  ${offer(r.offer)}`),
        priceNote,
        "https://whatcanihost.com/hosting-costs",
      ];
    default: {
      const lines = [`${d.apps.join(" + ")} · ${d.files_gb} GB of additional files`, size(d.server), d.planner];
      if (!d.server) lines.push(`Enter requirements in the planner for ${d.needs_input.join(", ")}`);
      else if (d.plans)
        lines.push(
          ...d.plans.map((p) => `${size(p)}\n  ${offer(p)}`),
          d.plans.length ? priceNote : "No verified offer fits this stack.",
        );
      return lines;
    }
  }
}

async function main() {
  const { message, url, command, json } = argumentsFor(process.argv.slice(2));
  if (message) return console.log(message);
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": `whatcanihost-cli/${version}` },
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const delay = response.headers.get("retry-after");
    throw Error(
      (data?.detail || `Unexpected response (HTTP ${response.status})`) + (delay ? ` Retry in ${delay}s.` : ""),
    );
  }
  console.log(
    json ? JSON.stringify(data, null, 2) : stripVTControlCharacters(render(command, data).filter(Boolean).join("\n")),
  );
}
main().catch((error) => {
  console.error(`whatcanihost: ${stripVTControlCharacters(error.message)}`);
  process.exitCode = 1;
});
