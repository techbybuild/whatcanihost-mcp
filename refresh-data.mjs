import { writeFile } from "node:fs/promises";

const response = await fetch("https://whatcanihost.com/api/hosting-costs", { signal: AbortSignal.timeout(20000) });
if (!response.ok) throw Error("Cost report unavailable");
const { rows, license } = await response.json();
if (license !== "https://creativecommons.org/licenses/by/4.0/" || !rows?.length || !rows.some((r) => r.offer))
  throw Error("Check the live report before replacing the snapshot.");
const headers = [
  "workload",
  "apps",
  "files_gb",
  "vcpu",
  "ram_gb",
  "disk_gb",
  "provider",
  "plan",
  "term_months",
  "usd_month",
  "checked_at",
  "link",
  "first_invoice_usd",
  "first_invoice_estimated",
  "total_committed_usd",
  "paid_through_months",
];
const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const csv = rows.map(({ apps, offer, ...row }) => {
  const data = { ...row, ...offer, apps: apps.join(" + ") };
  return headers.map((key) => quote(data[key])).join(",");
});
await writeFile(new URL("./data/hosting-costs.csv", import.meta.url), [headers.join(","), ...csv, ""].join("\n"));
