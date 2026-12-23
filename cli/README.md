# `@whatcanihost/cli`

Find self-hosted apps that fit your hardware, estimate a shared server and compare VPS costs from the terminal. The CLI uses the live [What Can I Host API](https://whatcanihost.com/developers).

- Free and read-only, with no API key or sign-up
- Node.js 22 or later, zero runtime dependencies
- Human-readable results by default, structured JSON with `--json`, errors on stderr

## Install & Quickstart

```sh
npx -y @whatcanihost/cli size linkding freshrss navidrome --files-gb 50
```

Or install globally.

```sh
npm install -g @whatcanihost/cli
whatcanihost --help
```

## Commands

| Command | Description |
| :--- | :--- |
| `search [words]` | Find apps by name, service or use case. Filter with `--platform`, `--max-ram-gb`, `--max-vcpu` and `--max-disk-gb`. Page with `--limit` (1–25) and `--offset`. |
| `app <slug>` | Check the tested workload, sizing evidence and project links. |
| `alternatives <service>` | Compare replacements and see what to check before switching. |
| `size <slugs...>` | Estimate one machine for up to 20 apps. Add `--files-gb` for personal files across the whole stack. |
| `plans <slugs...>` | Find up to five verified offers ranked by value for the same stack and file allowance. |
| `costs` | Compare the lowest verified prices found for example workloads. |

## Examples

```sh
whatcanihost search photos --max-ram-gb 4 --platform Docker
whatcanihost alternatives "Google Photos"
whatcanihost app immich
whatcanihost size linkding freshrss navidrome --files-gb 50
whatcanihost plans immich --files-gb 100 --json | jq '.plans[] | [.provider, .plan, .usd_month, .term_months]'
whatcanihost costs
```

A missing estimate produces a planner link and a list of apps that need input. Price matching waits for a complete stack. Prices show the 24-month USD average alongside the first invoice and total committed for complete billing terms. Check the offer date and billing term before comparing plans.

## Links & open data

- [REST endpoints and OpenAPI specification](https://whatcanihost.com/openapi.json)
- [MCP server and stdio bridge](https://github.com/techbybuild/whatcanihost-mcp/tree/main/mcp)
- [Hosting cost dataset and methodology](https://whatcanihost.com/hosting-costs)

## License

The package code is MIT. The hosting cost dataset is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit [What Can I Host](https://whatcanihost.com/hosting-costs) and [VPS Scouter](https://vpsscouter.com/data). Catalog adaptations from [Awesome Selfhosted](https://github.com/awesome-selfhosted/awesome-selfhosted-data) retain [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
