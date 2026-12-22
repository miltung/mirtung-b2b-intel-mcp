# Mirtung Labs B2B & AI Intelligence MCP Server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-miltung-mirtung-b2b-intel-mcp-49196943/badge.svg)](https://www.tensorblock.co/mcp/servers/github-miltung-mirtung-b2b-intel-mcp-49196943)

[![mirtung-b2b-intel-mcp MCP server - quality and maintenance score on Glama](https://glama.ai/mcp/servers/miltung/mirtung-b2b-intel-mcp/badges/score.svg)](https://glama.ai/mcp/servers/miltung/mirtung-b2b-intel-mcp) [![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/miltung/mirtung-b2b-intel-mcp)

**5-in-1 Model Context Protocol (MCP) server** giving Claude Desktop, Cursor, Windsurf, and custom AI agents instant, structured access to **5 ultra-lightweight (256MB) B2B & AI data engines** powered by [Mirtung Labs on Apify](https://apify.com/mirtung).

[![mirtung-b2b-intel-mcp MCP server - quality and maintenance score on Glama](https://glama.ai/mcp/servers/miltung/mirtung-b2b-intel-mcp/badges/card.svg)](https://glama.ai/mcp/servers/miltung/mirtung-b2b-intel-mcp)

---

## Included Tools (5 Flagship Data Engines)

| Tool Name | Underlying Apify Actor | What It Extracts |
| :--- | :--- | :--- |
| `search_academic_papers` | [Academic Research Papers 3-in-1](https://apify.com/mirtung/academic-research-papers-scraper) | **OpenAlex (250M+ works) + arXiv + PubMed** papers, abstracts, citations, DOIs, free PDFs, GitHub code links & RAG Markdown |
| `search_sec_edgar_filings` | [SEC EDGAR Filings Scraper](https://apify.com/mirtung/sec-edgar-filings-scraper) | US **10-K, 10-Q, 8-K, Form 4** insider trades, **13F-HR** holdings & **Form D** startup fundraises |
| `search_events_and_organizers` | [Eventbrite & Meetup 2-in-1](https://apify.com/mirtung/eventbrite-meetup-events-scraper) | Global **Eventbrite + Meetup** events, dates, venues, ticket pricing, RSVP counts & organizer profile URLs |
| `search_chrome_extensions_leads` | [Chrome Web Store Leads Scraper](https://apify.com/mirtung/chrome-web-store-scraper-leads) | Chrome extensions, install counts, ratings, **verified developer emails**, websites & **Manifest V2/V3** permissions |
| `search_hacker_news_b2b_leads` | [Hacker News B2B Leads Scraper](https://apify.com/mirtung/hacker-news-scraper-b2b-leads) | **Who is Hiring** jobs (salaries + decoded emails), **Show HN** launches & **Ask HN** buying-intent threads |

---

## Free Tier & Transparent Pricing

All 5 underlying Actors run on ultra-lightweight **256MB HTTP-only** containers with transparent Pay-Per-Event pricing (`$1.00 / 1,000 results`).

- **Apify Free Plan (`$5.00/mo` free credit):** Run roughly **4,500–5,000 structured records every month for free** — no credit card required.
- Get your free API token at [console.apify.com/account/integrations](https://console.apify.com/account/integrations).

---

## Quick Setup

### Claude Desktop / Cursor / Windsurf (`mcpServers`)

Add this to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "mirtung-b2b-intel": {
      "command": "npx",
      "args": ["-y", "mirtung-b2b-intel-mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Docker

```bash
docker build -t mirtung-b2b-intel-mcp .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_API_TOKEN" mirtung-b2b-intel-mcp
```

---

## Example Prompts for Your AI Agent

- *"Find the 10 most-cited 2024–2026 LLM agent papers across OpenAlex, arXiv, and PubMed with their GitHub links and free PDFs."*
- *"Pull the latest California startup Form D fundraises filed with the SEC this week."*
- *"Find upcoming AI & tech events in New York across Eventbrite and Meetup with organizer links."*
- *"Find Chrome extensions in `email finder` with at least 10,000 users that expose a verified developer email."*
- *"Extract remote AI engineering jobs with parsed salaries and emails from the latest Hacker News Who is Hiring thread."*

---

## License

MIT License © 2026 [Mirtung Labs](https://apify.com/mirtung)
