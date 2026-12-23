# `@whatcanihost/mcp`

Zero-dependency Model Context Protocol (MCP) stdio bridge for [What Can I Host](https://whatcanihost.com). Find self-hosted alternatives, check measured workloads, size a shared server and compare VPS plans.

- Free, read-only tools with no API key
- Node.js 22 or later for the stdio bridge
- Requests go to the live What Can I Host server

## Connect over Streamable HTTP

Remote clients can connect directly to `https://whatcanihost.com/mcp`.

```sh
claude mcp add --transport http whatcanihost https://whatcanihost.com/mcp
```

## Connect over stdio

For a client that launches a local command, add this configuration.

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

## Read-only tools

| Tool | Try asking |
| :--- | :--- |
| `search_apps` | Which photo apps fit a 4 GB server? |
| `get_app` | What did the Immich benchmark actually test? |
| `find_alternatives` | What should I check before replacing Google Photos? |
| `size_stack` | Size one server for linkding, FreshRSS, Navidrome and 50 GB of music. |
| `find_plans` | Compare VPS offers for Nextcloud with 100 GB of files. |
| `hosting_costs` | How does the price change when my photo library grows from 100 GB to 650 GB? |

Use the returned planner link if an app needs custom sizing. Cite price dates, billing terms, the 24-month USD average, first invoice and total committed.

## Links & open data

- [Setup and API documentation](https://whatcanihost.com/developers)
- [MCP server card](https://whatcanihost.com/.well-known/mcp/server-card.json)
- [Terminal CLI](https://github.com/techbybuild/whatcanihost-mcp/tree/main/cli)
- [Cost dataset and methodology](https://whatcanihost.com/hosting-costs)

## License

The package code is MIT. The hosting cost dataset is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit [What Can I Host](https://whatcanihost.com/hosting-costs) and [VPS Scouter](https://vpsscouter.com/data). Catalog adaptations from [Awesome Selfhosted](https://github.com/awesome-selfhosted/awesome-selfhosted-data) retain [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
