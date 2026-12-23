# What Can I Host MCP Server & Public API

How much server do you need for a photo library? Can a 4 GB home server run your bookmarks, RSS reader and music collection together? [What Can I Host](https://whatcanihost.com) answers those questions through a **free, read-only MCP server, command-line tool and JSON REST API**. No account or API key is required.

- [App directory and stack planner](https://whatcanihost.com)
- [Developer documentation](https://whatcanihost.com/developers) and [OpenAPI 3.1 specification](https://whatcanihost.com/openapi.json)
- **Remote MCP server** (Streamable HTTP) `https://whatcanihost.com/mcp`
- [MCP server card](https://whatcanihost.com/.well-known/mcp/server-card.json) and [LLM guide](https://whatcanihost.com/llms.txt)
- [Hosting costs](https://whatcanihost.com/hosting-costs) · [Live JSON](https://whatcanihost.com/api/hosting-costs) · [CSV snapshot](data/hosting-costs.csv) · CC BY 4.0
- [How we size servers](https://whatcanihost.com/how-it-works) and [where prices come from](https://vpsscouter.com/data)

Built and maintained by [Tech by Build](https://techbybuild.com) in the Netherlands. Sister projects include [Vinylscout](https://github.com/techbybuild/vinylscout-mcp), [Stofscout](https://github.com/techbybuild/stofscout-mcp) and [Ovenindex](https://github.com/techbybuild/ovenindex-mcp).

---

## Install the What Can I Host CLI

Run the [CLI](cli/README.md) with Node.js 22 or later. Both npm packages have zero runtime dependencies.

```sh
npx -y @whatcanihost/cli size linkding freshrss navidrome --files-gb 50
```

The example below uses the estimates from 23 December 2026. The planner counts shared system space once and adds the 50 GB file allowance once.

```text
linkding + freshrss + navidrome · 50 GB of additional files
2 vCPU · 4 GB RAM · 68 GB disk
https://whatcanihost.com/?apps=linkding%2Cfreshrss%2Cnavidrome&data=50
```

Install globally to explore other setups.

```sh
npm install -g @whatcanihost/cli

# Which photo apps fit a server with 4 GB of RAM?
whatcanihost search photos --max-ram-gb 4

# What changes if I switch from Google Photos?
whatcanihost alternatives "Google Photos"

# Which operations did the Immich benchmark cover?
whatcanihost app immich

# Compare plans for 100 GB of photos, then try 650 GB
whatcanihost plans immich --files-gb 100
whatcanihost plans immich --files-gb 650

# Extract the cost of each photo workload
whatcanihost costs --json | jq '.rows[] | select(.apps | index("Immich")) | [.files_gb, .disk_gb, .offer.usd_month]'
```

---

## Connect the Remote MCP Server

### Streamable HTTP

Enter this URL in a client that supports remote MCP servers.

```text
https://whatcanihost.com/mcp
```

For clients using an `mcpServers` configuration, add the following entry.

```json
{
  "mcpServers": {
    "whatcanihost": { "url": "https://whatcanihost.com/mcp" }
  }
}
```

### Local stdio via npm

For clients that launch a process, use the [stdio bridge](mcp/README.md). It forwards requests to the same live server.

```json
{
  "mcpServers": {
    "whatcanihost": {
      "command": "npx",
      "args": ["-y", "@whatcanihost/mcp"]
    }
  }
}
```

### Quick Test (`curl`)

```sh
curl -fsS https://whatcanihost.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

curl -fsS https://whatcanihost.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"size_stack","arguments":{"apps":"linkding,freshrss,navidrome","files_gb":50}}}'
```

## Available MCP Tools

| Tool | What it returns | Example arguments |
| :--- | :--- | :--- |
| `search_apps` | App slugs, summaries and individual server estimates. A hardware filter excludes apps without a usable estimate. | `{"q":"photos","max_ram_gb":4,"limit":5}` |
| `get_app` | Project links, requirements, workload tested, peak memory and estimate where available. | `{"slug":"immich"}` |
| `find_alternatives` | Self-hosted replacements for a service and practical migration checks. | `{"service":"Google Photos"}` |
| `size_stack` | Combined vCPU, RAM, disk space and a link that opens the stack in the planner. | `{"apps":"linkding,freshrss","files_gb":50}` |
| `find_plans` | Up to five verified VPS offers ranked by value, including first invoices, total commitments, billing terms, price dates and plan links. | `{"apps":"nextcloud","files_gb":100}` |
| `hosting_costs` | Example workloads and the lowest verified price found for each, with methodology. | `{}` |

---

## Public JSON REST API (`/api/v1/*`)

The [API index](https://whatcanihost.com/api/v1) lists each read-only endpoint. Query parameters use the MCP argument names. REST and MCP each allow 60 requests per minute per client. On HTTP 429, wait for the number of seconds in `Retry-After`.

```sh
curl -fsS 'https://whatcanihost.com/api/v1/apps?q=photos&platform=Docker&max_ram_gb=4&limit=5'
curl -fsS 'https://whatcanihost.com/api/v1/app?slug=immich'
curl -fsS 'https://whatcanihost.com/api/v1/alternatives?service=Google%20Photos'
curl -fsS 'https://whatcanihost.com/api/v1/stack?apps=linkding,freshrss,navidrome&files_gb=50'
curl -fsS 'https://whatcanihost.com/api/v1/plans?apps=nextcloud&files_gb=100'
curl -fsS 'https://whatcanihost.com/api/v1/costs'
```

Use `offset` and `limit` (1–25, default 10) to page through search results. Stack requests take 1–20 unique comma-separated slugs and 0–100,000 GB of additional files. Invalid requests return a JSON problem with a status, detail and hint.

---

## Open Dataset — Self-hosting Costs

[The CSV snapshot](data/hosting-costs.csv) covers a three-app server, a document archive, a personal cloud and three sizes of photo library. Compare the `files_gb` and `disk_gb` columns to see how much disk space the software and system add to the files themselves.

`usd_month` is the monthly average over 24 months. `first_invoice_usd` is the upfront payment. If `first_invoice_estimated` is true the amount comes from the advertised list rate. `total_committed_usd` includes the first invoice and full terms renewed within 24 months. `paid_through_months` shows their coverage. For example, 36 months at US$9.99 requires US$359.64 up front. Amounts include known setup fees and exclude taxes. Missing renewal rates default to the initial rate. Unknown invoice amounts are null.

`term_months` gives the billing term and `checked_at` records when the offer was checked. The [live report](https://whatcanihost.com/hosting-costs) explains how the plans are selected. Run `node refresh-data.mjs` to refresh a local copy of the CSV.

## Usage Guidelines for AI Assistants

- Search for slugs before estimating a stack. Use the combined estimate for apps that share a machine.
- When `server` is null, ask about the apps in `needs_input` and share the planner link. Missing requirements stay unknown.
- State the workload tested. A small import does not establish how fast a server will process a large archive.
- Cite What Can I Host and the returned app or planner link. When quoting prices, include VPS Scouter, the billing term, price date and 24-month basis. Check the provider’s checkout for taxes and current terms. VPS Scouter may earn a commission through provider links.

## License

Code, documentation, examples and configuration use the [MIT license](LICENSE). The hosting cost dataset is available under [CC BY 4.0](data/LICENSE.md). Credit [What Can I Host](https://whatcanihost.com/hosting-costs) and [VPS Scouter](https://vpsscouter.com/data).

Catalog adaptations from [Awesome Selfhosted contributors](https://github.com/awesome-selfhosted/awesome-selfhosted-data) retain [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). See [sources and attribution](https://whatcanihost.com/how-it-works#sources) for other inputs. Each project has its own software license.
