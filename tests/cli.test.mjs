import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import {
  AUDIT_HUB_URL,
  BADGES_HUB_URL,
  SUBMIT_FAST49_URL,
  auditHtmlJsonLdAndPricing,
  auditLlmsFullContent,
  auditLlmsTxtContent,
  auditRobotsTxtContent,
  buildBadgeSnippets,
  runCli,
  runDirectDomainAudit,
  runLiveApiAudit,
  runLocalDirectoryAudit,
  sanitizeDomain,
} from '../cli.mjs';

test('sanitizeDomain normalizes URLs and rejects localhost/private hosts', () => {
  assert.equal(sanitizeDomain('https://Stripe.COM/pricing'), 'stripe.com');
  assert.equal(sanitizeDomain('app.example.ai'), 'app.example.ai');
  assert.equal(sanitizeDomain('localhost'), '');
  assert.equal(sanitizeDomain('127.0.0.1'), '');
  assert.equal(sanitizeDomain('192.168.1.10'), '');
});

test('auditLlmsTxtContent catches HTML Soft-404 and scores valid markdown 30/30', () => {
  const soft404 = auditLlmsTxtContent('<!doctype html><html><head><title>App</title></head></html>', 'llms.txt', 'text/html');
  assert.equal(soft404.score, 0);
  assert.equal(soft404.soft404, true);
  assert.equal(soft404.findings[0].code, 'LLMS_TXT_HTML_SOFT404');

  const valid = auditLlmsTxtContent(
    [
      '# Acme AI',
      '',
      '> Fast API infrastructure for B2B teams.',
      '',
      '## Docs',
      '- [Overview](https://acme.ai/): Product overview',
      '- [Pricing](https://acme.ai/pricing): Monthly and annual plans',
      '- [API](https://acme.ai/docs): REST API specification',
    ].join('\n'),
  );
  assert.equal(valid.score, 30);
  assert.equal(valid.soft404, false);
});

test('auditLlmsFullContent, HTML @graph JSON-LD, SSR pricing, and robots.txt reach 100/100 on compliant fixture', () => {
  const full = auditLlmsFullContent('Detailed documentation '.repeat(50));
  assert.equal(full.score, 20);

  const html = `<!doctype html><html><head>
    <script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organization', name: 'Acme AI' },
        { '@type': 'SoftwareApplication', name: 'Acme CLI', offers: { '@type': 'Offer', price: '49' } },
        { '@type': 'FAQPage' },
      ],
    })}</script>
  </head><body><h1>Pricing</h1><p>Pro Plan $49 per month or $490 per year.</p></body></html>`;

  const htmlRes = auditHtmlJsonLdAndPricing(html);
  assert.equal(htmlRes.schemaScore, 25);
  assert.equal(htmlRes.pricingScore, 15);
  assert.equal(htmlRes.hasGraph, true);

  const robots = auditRobotsTxtContent(
    [
      'User-agent: GPTBot',
      'Allow: /',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      'User-agent: PerplexityBot',
      'Allow: /',
      'User-agent: ClaudeBot',
      'Allow: /',
    ].join('\n'),
  );
  assert.equal(robots.score, 10);
});

test('runLocalDirectoryAudit runs end-to-end on E:\\Temp fixture and passes CLI threshold gate', async () => {
  const tmpRoot = path.join('E:\\Temp', `llms-geo-cli-test-${Date.now()}`);
  fs.mkdirSync(tmpRoot, { recursive: true });
  try {
    fs.writeFileSync(
      path.join(tmpRoot, 'llms.txt'),
      '# Sample SaaS\n\n> Summary here.\n\n## Core\n- [Home](https://sample.io/)\n- [Pricing](https://sample.io/pricing)\n- [Docs](https://sample.io/docs)\n',
      'utf8',
    );
    fs.writeFileSync(path.join(tmpRoot, 'llms-full.txt'), 'Technical docs context block. '.repeat(45), 'utf8');
    fs.writeFileSync(
      path.join(tmpRoot, 'robots.txt'),
      'User-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(tmpRoot, 'index.html'),
      `<html><head><script type="application/ld+json">{"@graph":[{"@type":"Organization"},{"@type":"SoftwareApplication"},{"@type":"Offer","price":"29"}]}</script></head><body>Starter $29 monthly</body></html>`,
      'utf8',
    );

    const report = runLocalDirectoryAudit(tmpRoot, { domain: 'sample.io' });
    assert.equal(report.score, 100);
    assert.equal(report.grade, 'A');
    assert.ok(report.badge.markdown.includes('https://api.useaitools.me/v1/badge/geo/sample.io.svg'));

    const lines = [];
    const code = await runCli(['--dir', tmpRoot, '--domain', 'sample.io', '--threshold', '90', '--json'], {
      stdout: (s) => lines.push(s),
    });
    assert.equal(code, 0);
    const parsed = JSON.parse(lines.join('\n'));
    assert.equal(parsed.score, 100);

    const failCode = await runCli(['--dir', tmpRoot, '--domain', 'sample.io', '--threshold', '101'], {
      stdout: () => {},
    });
    assert.equal(failCode, 1);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('runLiveApiAudit and runDirectDomainAudit use mocked fetch without network dependency', async () => {
  const mockApiFetch = async (url) => {
    if (String(url).includes('/v1/public/geo-quick-check')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          domain: 'acme.ai',
          score: 82,
          grade: 'B',
          checks: { llmsTxt: { score: 30, max: 30 } },
          gaps: ['Expand llms-full.txt'],
        }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        badgeUrl: 'https://api.useaitools.me/v1/badge/geo/acme.ai.svg?theme=light&style=flat',
        targetUrl: 'https://useaitools.me/audit/?d=acme.ai',
        snippets: {
          markdown: '[![Verified](https://api.useaitools.me/v1/badge/geo/acme.ai.svg?theme=light&style=flat)](https://useaitools.me/audit/?d=acme.ai)',
          html: '<a href="https://useaitools.me/audit/?d=acme.ai"><img src="https://api.useaitools.me/v1/badge/geo/acme.ai.svg?theme=light&style=flat" /></a>',
        },
      }),
    };
  };

  const live = await runLiveApiAudit('acme.ai', { theme: 'light', style: 'flat', fetchImpl: mockApiFetch });
  assert.equal(live.mode, 'live-api');
  assert.equal(live.score, 82);
  assert.ok(live.badge.markdown.includes('theme=light&style=flat'));

  const directFetch = async (url) => {
    const u = String(url);
    if (u.endsWith('/llms.txt')) {
      return { ok: true, status: 200, headers: new Headers({ 'content-type': 'text/html' }), text: async () => '<!doctype html><html></html>' };
    }
    if (u.endsWith('/robots.txt')) {
      return { ok: true, status: 200, headers: new Headers({ 'content-type': 'text/plain' }), text: async () => 'User-agent: *\nAllow: /' };
    }
    return { ok: false, status: 404, headers: new Headers(), text: async () => '' };
  };
  const direct = await runDirectDomainAudit('soft404.dev', { fetchImpl: directFetch });
  assert.equal(direct.mode, 'direct-http');
  assert.equal(direct.checks.llmsTxt.soft404, true);
  assert.equal(direct.checks.llmsTxt.score, 0);
});

test('Pure Track A isolation: zero Track B or billing-redline leaks', () => {
  assert.ok(SUBMIT_FAST49_URL.startsWith('https://useaitools.me/submit/'));
  assert.equal(AUDIT_HUB_URL, 'https://useaitools.me/audit/');
  assert.equal(BADGES_HUB_URL, 'https://useaitools.me/badges/');

  const badge = buildBadgeSnippets({ domain: 'example.com' });
  const files = ['cli.mjs', 'package.json', 'README.md', 'tests/cli.test.mjs'];
  const banned = [
    new RegExp(['tryouraitools', 'com'].join('\\.'), 'i'),
    new RegExp(['creem', 'io'].join('\\.'), 'i'),
    new RegExp(['workers', 'dev'].join('\\.'), 'i'),
    new RegExp(['per', 'manent'].join(''), 'i'),
    new RegExp(['life', 'time'].join(''), 'i'),
    new RegExp(['for', 'ever'].join(''), 'i'),
    new RegExp(['per', 'petual'].join(''), 'i'),
    new RegExp(['g', 'mail\\.com'].join(''), 'i'),
    new RegExp(['u', 'sdt'].join(''), 'i'),
    new RegExp(['trc', '20'].join(''), 'i'),
    new RegExp(['erc', '20'].join(''), 'i'),
    /\u2014/,
  ];

  assert.ok(badge.markdown.includes('api.useaitools.me/v1/badge/geo/example.com.svg'));
  for (const rel of files) {
    const content = fs.readFileSync(path.resolve(import.meta.dirname, '..', rel), 'utf8');
    for (const pat of banned) {
      assert.equal(pat.test(content), false, `${rel} matched banned pattern ${pat}`);
    }
  }
});
