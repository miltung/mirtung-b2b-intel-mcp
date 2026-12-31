#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const APIFY_API_BASE = 'https://api.apify.com/v2';

function getToken() {
    return (process.env.APIFY_TOKEN || process.env.APIFY_API_TOKEN || '').trim();
}

async function runApifyActor(actorSlug, input, { timeoutSecs = 120 } = {}) {
    const token = getToken();
    if (!token) {
        return {
            isError: true,
            content: [
                {
                    type: 'text',
                    text: [
                        'Missing APIFY_TOKEN environment variable.',
                        'Get your free Apify API token ($5/month free credit ≈ 4,500–5,000 results/mo) at:',
                        'https://console.apify.com/account/integrations',
                        '',
                        `Or run this Actor directly in Apify Console: https://apify.com/${actorSlug.replace('~', '/')}`,
                    ].join('\n'),
                },
            ],
        };
    }

    const url = `${APIFY_API_BASE}/acts/${encodeURIComponent(actorSlug)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&memory=256&timeout=${timeoutSecs}`;

    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'MirtungB2BIntelMCP/1.0',
            },
            body: JSON.stringify(input),
            signal: AbortSignal.timeout((timeoutSecs + 15) * 1000),
        });

        if (!res.ok) {
            const errBody = await res.text().catch(() => '');
            return {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: `Apify Actor "${actorSlug}" returned HTTP ${res.status}: ${errBody.slice(0, 400)}`,
                    },
                ],
            };
        }

        const items = await res.json();
        return {
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(
                        {
                            actor: actorSlug.replace('~', '/'),
                            count: Array.isArray(items) ? items.length : 0,
                            results: items,
                        },
                        null,
                        2,
                    ),
                },
            ],
        };
    } catch (err) {
        return {
            isError: true,
            content: [
                {
                    type: 'text',
                    text: `Error calling Apify Actor "${actorSlug}": ${err.message}`,
                },
            ],
        };
    }
}

const server = new McpServer({
    name: 'mirtung-b2b-intel-mcp',
    version: '1.1.0',
});

// 1. Academic Research Papers (OpenAlex + arXiv + PubMed 3-in-1)
server.tool(
    'search_academic_papers',
    'Search and extract structured scholarly papers, abstracts, citation counts, DOIs, free PDF URLs, GitHub/Hugging Face code links, and RAG-ready Markdown across OpenAlex (250M+ works), arXiv, and PubMed. Use for AI/ML literature reviews, biomedical R&D, or Google Scholar-style citation lookups. Do NOT use for general web news or SEC filings. Read-only external call to Apify Actor mirtung/academic-research-papers-scraper (256MB, Pay-Per-Event).',
    {
        mode: z.enum(['all_sources', 'openalex', 'arxiv', 'pubmed', 'doi_or_id_lookup']).default('all_sources')
            .describe("Database(s) to query: 'all_sources' (balanced 3-in-1), 'openalex' (citations), 'arxiv' (AI/CS preprints), 'pubmed' (biomedical), or 'doi_or_id_lookup'."),
        query: z.string().optional().default('large language model agents')
            .describe("Research topic or keywords (e.g., 'retrieval augmented generation', 'GLP-1 semaglutide')."),
        identifiers: z.array(z.string()).optional()
            .describe("DOIs ('10.1038/s41586-021-03819-2'), arXiv IDs ('1706.03762'), or PubMed PMIDs ('34265844') for 'doi_or_id_lookup' mode."),
        sortBy: z.enum(['relevance', 'newest', 'citations']).default('relevance')
            .describe("Result ordering: 'relevance', 'newest', or 'citations' (most cited first)."),
        yearFrom: z.number().int().min(1900).max(2030).optional()
            .describe('Minimum publication year filter (e.g., 2024).'),
        openAccessOnly: z.boolean().default(false)
            .describe('Set true to return only Open Access papers with free PDFs.'),
        arxivCategory: z.string().optional()
            .describe("Optional arXiv category code (e.g., 'cs.AI', 'cs.CL', 'cs.LG', 'q-bio.BM')."),
        authorFilter: z.string().optional()
            .describe("Optional author name filter (e.g., 'Yann LeCun')."),
        maxResults: z.number().int().min(1).max(100).default(10)
            .describe('Maximum deduplicated papers to return (1–100, default 10).'),
    },
    async (args) => runApifyActor('mirtung~academic-research-papers-scraper', {
        ...args,
        includeMarkdown: true,
    }),
);

// 2. SEC EDGAR Filings (10-K, 8-K, 13F, Form 4, Startup Form D)
server.tool(
    'search_sec_edgar_filings',
    'Extract official US SEC EDGAR corporate filings including 10-K, 10-Q, 8-K, Form 4 insider trades, 13F-HR institutional holdings, and startup Form D private fundraises with direct SEC document URLs. Use for equity research, VC deal-flow scouting, or insider tracking. Do NOT use for non-US filings or stock price quotes. Read-only external call to Apify Actor mirtung/sec-edgar-filings-scraper (256MB, Pay-Per-Event).',
    {
        mode: z.enum(['company_filings', 'full_text_search', 'startup_form_d', 'insider_and_13f']).default('startup_form_d')
            .describe("'company_filings' (by ticker/CIK), 'full_text_search' (keyword across filings), 'startup_form_d' (private startup raises), or 'insider_and_13f' (Form 4 & 13F-HR)."),
        tickersOrCiks: z.array(z.string()).optional()
            .describe("US stock tickers or CIKs (e.g., ['NVDA', 'AAPL']) for 'company_filings' or 'insider_and_13f'."),
        query: z.string().optional()
            .describe("Search phrase or state/location filter (e.g., 'California', 'artificial intelligence') for 'full_text_search' or 'startup_form_d'."),
        formTypes: z.array(z.string()).optional()
            .describe("Optional SEC form filter (e.g., ['10-K', '8-K'] or ['D', 'D/A'])."),
        includeDocumentText: z.boolean().default(false)
            .describe('Set true to fetch clean plain-text excerpts of the SEC filing documents.'),
        maxResults: z.number().int().min(1).max(100).default(15)
            .describe('Maximum filings to return (1–100, default 15).'),
    },
    async (args) => runApifyActor('mirtung~sec-edgar-filings-scraper', args),
);

// 3. Global Events & Organizer Leads (Eventbrite + Meetup 2-in-1)
server.tool(
    'search_events_and_organizers',
    'Discover upcoming in-person and online events across Eventbrite and Meetup with dates, venues, cities, ticket pricing, Meetup RSVP counts, organizer names/URLs, and RAG-ready Markdown. Use for B2B event sponsorship leads, local tech/AI networking discovery, or weekly event digests. Do NOT use for flights or hotels. Read-only external call to Apify Actor mirtung/eventbrite-meetup-events-scraper (256MB, Pay-Per-Event).',
    {
        mode: z.enum(['all_sources', 'eventbrite', 'meetup', 'direct_urls']).default('all_sources')
            .describe("'all_sources' (Eventbrite + Meetup 2-in-1), 'eventbrite', 'meetup', or 'direct_urls'."),
        query: z.string().optional().default('ai')
            .describe("Event topic or industry keyword (e.g., 'ai', 'startup networking', 'fintech', 'saas')."),
        location: z.string().optional().default('New York')
            .describe("City name (e.g., 'New York', 'San Francisco', 'London', 'Austin', 'Berlin', 'Singapore', 'Seoul') or 'Online'."),
        eventUrls: z.array(z.string()).optional()
            .describe("Direct Eventbrite or Meetup event URLs when mode is 'direct_urls'."),
        onlineOnly: z.boolean().default(false)
            .describe('Set true to return only virtual/online events.'),
        freeOnly: z.boolean().default(false)
            .describe('Set true to filter for free events.'),
        maxResults: z.number().int().min(1).max(100).default(15)
            .describe('Maximum deduplicated events to return (1–100, default 15).'),
    },
    async (args) => runApifyActor('mirtung~eventbrite-meetup-events-scraper', {
        ...args,
        includeMarkdown: true,
    }),
);

// 4. Chrome Web Store Extensions, Developer Emails & Manifest V3 Audit
server.tool(
    'search_chrome_extensions_leads',
    'Extract Chrome Web Store extensions with exact install counts, ratings, verified developer contact emails, websites, and Manifest V2/V3 security permissions. Use for Micro-PE extension acquisition scouting, SaaS competitor intelligence, B2B developer lead generation, or browser security audits. Do NOT use for mobile iOS/Android apps. Read-only external call to Apify Actor mirtung/chrome-web-store-scraper-leads (256MB, Pay-Per-Event).',
    {
        mode: z.enum(['search', 'category', 'direct_urls']).default('search')
            .describe("'search' (keyword discovery), 'category' (top extensions in a category), or 'direct_urls' (exact URLs or 32-char IDs)."),
        queries: z.array(z.string()).optional()
            .describe("Search keywords for 'search' mode (e.g., ['ai scraper', 'email finder', 'crm'])."),
        category: z.string().optional()
            .describe("Category slug for 'category' mode (e.g., 'productivity/workflow', 'productivity/developer', 'lifestyle/shopping')."),
        extensionUrlsOrIds: z.array(z.string()).optional()
            .describe("Chrome Web Store URLs or 32-character extension IDs for 'direct_urls' mode."),
        minUsers: z.number().int().min(0).default(0)
            .describe('Minimum user/install count filter (e.g., 10000 for established extensions).'),
        onlyWithDeveloperEmail: z.boolean().default(false)
            .describe('Set true to return only extensions that expose a verified public developer email.'),
        maxResults: z.number().int().min(1).max(100).default(15)
            .describe('Maximum extensions to return (1–100, default 15).'),
    },
    async (args) => runApifyActor('mirtung~chrome-web-store-scraper-leads', {
        ...args,
        includeMarkdown: true,
    }),
);

// 5. Hacker News B2B Leads, Who is Hiring & Buying Intent
server.tool(
    'search_hacker_news_b2b_leads',
    "Extract Hacker News tech leads including 'Who is Hiring' remote/AI jobs (with parsed salaries and decoded recruiter emails), 'Show HN' startup launches, 'Ask HN' software buying-intent threads, and keyword discussions. Use for B2B SaaS outbound leads, tech recruiting, or developer sentiment tracking. Do NOT use for general mainstream news. Read-only external call to Apify Actor mirtung/hacker-news-scraper-b2b-leads (256MB, Pay-Per-Event).",
    {
        mode: z.enum(['search', 'top_front_page', 'show_hn_launches', 'who_is_hiring', 'ask_hn_buying_intent']).default('who_is_hiring')
            .describe("'who_is_hiring' (monthly tech jobs with emails/salaries), 'show_hn_launches', 'ask_hn_buying_intent', 'top_front_page', or 'search'."),
        query: z.string().optional()
            .describe("Optional filter keyword (e.g., 'remote AI', 'B2B SaaS', 'scraping')."),
        hiringMonth: z.string().optional()
            .describe("Optional month for 'who_is_hiring' mode (e.g., 'December 2026' or '2026-12'). Defaults to latest."),
        maxResults: z.number().int().min(1).max(100).default(15)
            .describe('Maximum Hacker News items to return (1–100, default 15).'),
    },
    async (args) => runApifyActor('mirtung~hacker-news-scraper-b2b-leads', args),
);

// 6. EU TED & UK Government Public Procurement Tenders
server.tool(
    'search_eu_uk_public_tenders',
    'Search and monitor active European Union (TED v3) and UK Government (Contracts Finder OCDS) public procurement tenders with buyer names, contact emails, estimated values, CPV codes, submission deadlines, and direct official notice links. Use for public-sector B2B bid pipelines and government contract discovery. Do NOT use for US federal SAM.gov tenders. Read-only external call to Apify Actor mirtung/eu-uk-tenders-mcp-scanner (256MB, Pay-Per-Event).',
    {
        sources: z.array(z.enum(['EU_TED', 'UK_CONTRACTS_FINDER'])).default(['EU_TED', 'UK_CONTRACTS_FINDER'])
            .describe("Procurement portals to query: 'EU_TED', 'UK_CONTRACTS_FINDER', or both."),
        keywords: z.array(z.string()).optional()
            .describe("Industry or scope keywords (e.g., ['cloud', 'cybersecurity', 'software'])."),
        countries: z.array(z.string()).optional()
            .describe("Optional 3-letter ISO country codes for EU TED (e.g., ['DEU', 'FRA', 'NLD'])."),
        cpvCodes: z.array(z.string()).optional()
            .describe("Optional CPV sector codes (e.g., ['72'] for IT/software services)."),
        daysBack: z.number().int().min(1).max(90).default(7)
            .describe('Lookback window in days (1–90, default 7).'),
        onlyOpenTenders: z.boolean().default(true)
            .describe('Set true to exclude already-awarded historical notices.'),
        maxItems: z.number().int().min(1).max(100).default(20)
            .describe('Maximum unified tenders to return (1–100, default 20).'),
    },
    async (args) => runApifyActor('mirtung~eu-uk-tenders-mcp-scanner', args),
);

async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

main().catch((err) => {
    console.error('Fatal MCP server error:', err);
    process.exit(1);
});
