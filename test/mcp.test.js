import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.resolve(__dirname, '..', 'src', 'index.js');

function sendJsonRpc(messages, envOverrides = {}) {
    return new Promise((resolve, reject) => {
        const proc = spawn(process.execPath, [ENTRY], {
            env: { ...process.env, APIFY_TOKEN: '', APIFY_API_TOKEN: '', ...envOverrides },
            stdio: ['pipe', 'pipe', 'pipe'],
        });

        let stdout = '';
        let stderr = '';
        proc.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
        proc.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
        proc.on('error', reject);
        proc.on('close', () => {
            const parsed = stdout
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l) => {
                    try { return JSON.parse(l); } catch { return null; }
                })
                .filter(Boolean);
            resolve({ parsed, stderr });
        });

        for (const msg of messages) {
            proc.stdin.write(`${JSON.stringify(msg)}\n`);
        }
        proc.stdin.end();
    });
}

test('MCP server completes initialize handshake and exposes all 6 read-only tools', async () => {
    const { parsed } = await sendJsonRpc([
        {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: { name: 'ci-test', version: '1.0.0' },
            },
        },
        { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    ]);

    const initResp = parsed.find((m) => m.id === 1);
    assert.ok(initResp?.result?.serverInfo, 'initialize response should include serverInfo');
    assert.equal(initResp.result.serverInfo.name, 'mirtung-b2b-intel-mcp');
    assert.equal(initResp.result.serverInfo.version, '1.1.0');

    const listResp = parsed.find((m) => m.id === 2);
    const tools = listResp?.result?.tools || [];
    const names = tools.map((t) => t.name).sort();

    assert.deepEqual(names, [
        'search_academic_papers',
        'search_chrome_extensions_leads',
        'search_eu_uk_public_tenders',
        'search_events_and_organizers',
        'search_hacker_news_b2b_leads',
        'search_sec_edgar_filings',
    ]);

    for (const tool of tools) {
        assert.ok(tool.description && tool.description.length > 40, `tool ${tool.name} should have a detailed description`);
        assert.equal(tool.inputSchema?.type, 'object', `tool ${tool.name} should have an object inputSchema`);
    }
});

test('Calling a tool without APIFY_TOKEN returns a graceful structured error', async () => {
    const { parsed } = await sendJsonRpc([
        {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: { name: 'ci-test', version: '1.0.0' },
            },
        },
        {
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/call',
            params: {
                name: 'search_eu_uk_public_tenders',
                arguments: { sources: ['EU_TED'], maxItems: 5 },
            },
        },
    ]);

    const callResp = parsed.find((m) => m.id === 2);
    assert.ok(callResp?.result?.isError, 'missing token should return isError: true');
    assert.match(callResp.result.content[0].text, /Missing APIFY_TOKEN/);
});
