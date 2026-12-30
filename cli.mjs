#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const CLI_VERSION = '1.0.1';
export const TRACK_A_ORIGIN = 'https://useaitools.me';
export const API_ORIGIN = 'https://api.useaitools.me';
export const AUDIT_HUB_URL = `${TRACK_A_ORIGIN}/audit/`;
export const BADGES_HUB_URL = `${TRACK_A_ORIGIN}/badges/`;
export const SUBMIT_FAST49_URL = `${TRACK_A_ORIGIN}/submit/?tier=fast49&utm_source=github&utm_medium=cli&utm_campaign=llms_geo_cli`;
export const SUBMIT_FEATURED199_URL = `${TRACK_A_ORIGIN}/submit/?tier=featured199&utm_source=github&utm_medium=cli&utm_campaign=llms_geo_cli`;

export const AI_CRAWLERS = ['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot'];

export function sanitizeDomain(raw) {
  let clean = String(raw || '').trim().toLowerCase();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) {
    try {
      clean = new URL(clean).hostname.toLowerCase();
    } catch {
      return '';
    }
  } else {
    clean = clean.split('/')[0].split('?')[0].split('#')[0].split(':')[0].trim();
  }
  if (!clean || clean.length > 253 || !clean.includes('.')) return '';
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(clean)) {
    return '';
  }
  if (!/^[a-z0-9.-]+$/.test(clean) || clean.startsWith('.') || clean.endsWith('.') || clean.includes('..')) {
    return '';
  }
  return clean;
}

export function gradeForScore(score) {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 55) return 'C';
  if (score >= 35) return 'D';
  return 'F';
}

export function isHtmlSoft404(text, contentType = '') {
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('text/html')) return true;
  const s = String(text || '').trim().slice(0, 800).toLowerCase();
  return (
    s.startsWith('<!doctype html') ||
    s.startsWith('<html') ||
    /<head[\s>]/i.test(s) ||
    /<body[\s>]/i.test(s) ||
    /<title[\s>]/i.test(s)
  );
}

export function auditLlmsTxtContent(raw, target = 'llms.txt', contentType = '') {
  const findings = [];
  const text = String(raw || '').replace(/\r\n/g, '\n');

  if (!text.trim()) {
    findings.push({
      severity: 'HIGH',
      code: 'LLMS_TXT_EMPTY',
      target,
      detail: 'llms.txt is missing or empty (-30 pts). Add "# Product Name", "> summary", "## Sections", and >=3 HTTPS Markdown links.',
    });
    return { score: 0, max: 30, present: false, soft404: false, h1: false, summary: false, linkCount: 0, findings };
  }

  if (isHtmlSoft404(text, contentType)) {
    findings.push({
      severity: 'CRITICAL',
      code: 'LLMS_TXT_HTML_SOFT404',
      target,
      detail: 'llms.txt returned HTML instead of plain-text Markdown (Soft-404 trap, -30 pts).',
    });
    return { score: 0, max: 30, present: false, soft404: true, h1: false, summary: false, linkCount: 0, findings };
  }

  const lines = text.split('\n');
  let hasH1 = false;
  let hasSummary = false;
  let h2Count = 0;
  let linkCount = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^#\s+\S+/.test(line)) {
      hasH1 = true;
    } else if (/^>\s+\S+/.test(line)) {
      hasSummary = true;
    } else if (/^##\s+\S+/.test(line)) {
      h2Count += 1;
    }
    const matches = line.match(/\[[^\]]+\]\(https?:\/\/[^)\s]+\)/g);
    if (matches) linkCount += matches.length;
  }

  let score = 10;
  if (hasH1) score += 6;
  else {
    findings.push({
      severity: 'HIGH',
      code: 'LLMS_TXT_MISSING_H1',
      target,
      detail: 'Missing top-level "# Product Name" heading in llms.txt (-6 pts).',
    });
  }

  if (hasSummary) score += 5;
  else {
    findings.push({
      severity: 'WARN',
      code: 'LLMS_TXT_MISSING_SUMMARY',
      target,
      detail: 'Missing "> concise positioning summary" blockquote in llms.txt (-5 pts).',
    });
  }

  if (h2Count >= 1) score += 3;
  else {
    findings.push({
      severity: 'WARN',
      code: 'LLMS_TXT_MISSING_H2',
      target,
      detail: 'Add at least one "## Section" heading to organize key docs in llms.txt (-3 pts).',
    });
  }

  if (linkCount >= 3) score += 6;
  else if (linkCount >= 1) {
    score += 3;
    findings.push({
      severity: 'WARN',
      code: 'LLMS_TXT_FEW_LINKS',
      target,
      detail: `Found ${linkCount} HTTPS link(s) in llms.txt; include >=3 canonical docs/pricing links (-3 pts).`,
    });
  } else {
    findings.push({
      severity: 'HIGH',
      code: 'LLMS_TXT_NO_LINKS',
      target,
      detail: 'No HTTPS Markdown links found in llms.txt (-6 pts).',
    });
  }

  return {
    score: Math.min(30, score),
    max: 30,
    present: true,
    soft404: false,
    h1: hasH1,
    summary: hasSummary,
    h2Count,
    linkCount,
    findings,
  };
}

export function auditLlmsFullContent(raw, target = 'llms-full.txt', contentType = '') {
  const findings = [];
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) {
    findings.push({
      severity: 'HIGH',
      code: 'LLMS_FULL_MISSING',
      target,
      detail: 'llms-full.txt is missing (-20 pts). Publish full markdown docs/specs for deep AI retrieval.',
    });
    return { score: 0, max: 20, present: false, soft404: false, chars: 0, findings };
  }

  if (isHtmlSoft404(text, contentType)) {
    findings.push({
      severity: 'CRITICAL',
      code: 'LLMS_FULL_HTML_SOFT404',
      target,
      detail: 'llms-full.txt returned HTML instead of plain-text Markdown (Soft-404 trap, -20 pts).',
    });
    return { score: 0, max: 20, present: false, soft404: true, chars: 0, findings };
  }

  const chars = text.length;
  let score = 0;
  if (chars >= 800) {
    score = 20;
  } else if (chars >= 200) {
    score = 12;
    findings.push({
      severity: 'WARN',
      code: 'LLMS_FULL_THIN',
      target,
      detail: `llms-full.txt is short (${chars} chars). Expand to >=800 chars with architecture, pricing, and API docs (-8 pts).`,
    });
  } else {
    score = 5;
    findings.push({
      severity: 'HIGH',
      code: 'LLMS_FULL_STUB',
      target,
      detail: `llms-full.txt is only ${chars} chars (-15 pts).`,
    });
  }

  return { score, max: 20, present: true, soft404: false, chars, findings };
}

export function extractJsonLdBlocks(html) {
  const blocks = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(String(html || ''))) !== null) {
    const raw = m[1].trim();
    if (!raw) continue;
    try {
      blocks.push(JSON.parse(raw));
    } catch {
      blocks.push({ __parseError: true, raw });
    }
  }
  return blocks;
}

function collectTypesFromJsonLd(node, typesSet) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectTypesFromJsonLd(item, typesSet);
    return;
  }
  if (node['@type']) {
    const rawTypes = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
    for (const t of rawTypes) typesSet.add(String(t));
  }
  if (Array.isArray(node['@graph'])) {
    collectTypesFromJsonLd(node['@graph'], typesSet);
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === 'object') collectTypesFromJsonLd(val, typesSet);
  }
}

export function auditHtmlJsonLdAndPricing(html, target = 'index.html') {
  const findings = [];
  const content = String(html || '');
  if (!content.trim()) {
    return {
      schemaScore: 0,
      schemaMax: 25,
      pricingScore: 0,
      pricingMax: 15,
      hasGraph: false,
      types: [],
      findings: [
        {
          severity: 'HIGH',
          code: 'HTML_EMPTY',
          target,
          detail: 'HTML response is empty; cannot verify @graph JSON-LD or SSR pricing.',
        },
      ],
    };
  }

  const blocks = extractJsonLdBlocks(content);
  const typesSet = new Set();
  let hasGraph = false;
  let validBlocks = 0;
  let parseErrors = 0;

  for (const b of blocks) {
    if (b && b.__parseError) {
      parseErrors += 1;
      continue;
    }
    validBlocks += 1;
    if (b && Array.isArray(b['@graph']) && b['@graph'].length > 0) hasGraph = true;
    collectTypesFromJsonLd(b, typesSet);
  }

  let schemaScore = 0;
  if (parseErrors > 0) {
    findings.push({
      severity: 'HIGH',
      code: 'JSONLD_PARSE_ERROR',
      target,
      detail: `Found ${parseErrors} malformed application/ld+json script block(s).`,
    });
  }

  if (validBlocks === 0) {
    findings.push({
      severity: 'HIGH',
      code: 'JSONLD_MISSING',
      target,
      detail: 'No valid application/ld+json found in SSR HTML (-25 pts). Add an @graph Schema.org block.',
    });
  } else {
    schemaScore += 10;
    if (hasGraph) {
      schemaScore += 7;
    } else {
      findings.push({
        severity: 'WARN',
        code: 'JSONLD_NO_GRAPH',
        target,
        detail: 'JSON-LD lacks unified "@graph" array linking SoftwareApplication, Organization, and FAQPage (-7 pts).',
      });
    }
    const coreHits = ['SoftwareApplication', 'WebApplication', 'Organization', 'Product', 'FAQPage'].filter((t) =>
      typesSet.has(t),
    );
    if (coreHits.length >= 2) {
      schemaScore += 8;
    } else if (coreHits.length === 1) {
      schemaScore += 4;
      findings.push({
        severity: 'WARN',
        code: 'JSONLD_SPARSE_TYPES',
        target,
        detail: `Only found ${coreHits.join(', ')} in JSON-LD; add Organization + SoftwareApplication + FAQPage (-4 pts).`,
      });
    } else {
      findings.push({
        severity: 'WARN',
        code: 'JSONLD_LOW_SIGNAL_TYPES',
        target,
        detail: 'Add SoftwareApplication / Organization / FAQPage @type entities inside @graph (-8 pts).',
      });
    }
  }

  // SSR Pricing Pillar (15 pts)
  const stripped = content.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const hasPriceSignal = /(?:\$|USD|EUR|€|£)\s?\d+(?:[.,]\d+)?/i.test(stripped) || /\bfree\s+tier\b|\bfree\s+plan\b/i.test(stripped);
  const hasBillingCadence = /\b(?:per\s+month|\/mo|monthly|per\s+year|\/yr|annual|billing)\b/i.test(stripped);
  const hasOfferSchema = typesSet.has('Offer') || /"price"\s*:/i.test(content);

  let pricingScore = 0;
  if (hasPriceSignal) pricingScore += 8;
  else {
    findings.push({
      severity: 'HIGH',
      code: 'PRICING_SSR_MISSING',
      target,
      detail: 'No machine-readable pricing amounts ($/EUR/Free tier) found in SSR HTML (-8 pts).',
    });
  }
  if (hasBillingCadence) pricingScore += 4;
  else {
    findings.push({
      severity: 'WARN',
      code: 'PRICING_CADENCE_UNCLEAR',
      target,
      detail: 'Include explicit monthly/annual cadence keywords in SSR HTML (-4 pts).',
    });
  }
  if (hasOfferSchema) pricingScore += 3;
  else {
    findings.push({
      severity: 'WARN',
      code: 'PRICING_NO_OFFER_SCHEMA',
      target,
      detail: 'Add Schema.org Offer / price properties inside JSON-LD (-3 pts).',
    });
  }

  return {
    schemaScore: Math.min(25, schemaScore),
    schemaMax: 25,
    pricingScore: Math.min(15, pricingScore),
    pricingMax: 15,
    hasGraph,
    types: Array.from(typesSet),
    findings,
  };
}

export function auditRobotsTxtContent(raw, target = 'robots.txt', contentType = '') {
  const findings = [];
  const text = String(raw || '');
  if (!text.trim() || isHtmlSoft404(text, contentType)) {
    findings.push({
      severity: 'HIGH',
      code: 'ROBOTS_MISSING',
      target,
      detail: 'robots.txt missing or returned HTML (-10 pts). Add explicit Allow rules for GPTBot, OAI-SearchBot, PerplexityBot, and ClaudeBot.',
    });
    return { score: 0, max: 10, allowedBots: [], blockedBots: [], findings };
  }

  const lines = text.split(/\r?\n/);
  let currentAgents = [];
  const agentRules = new Map();

  for (const rawLine of lines) {
    const clean = rawLine.split('#')[0].trim();
    if (!clean) {
      currentAgents = [];
      continue;
    }
    const idx = clean.indexOf(':');
    if (idx === -1) continue;
    const key = clean.slice(0, idx).trim().toLowerCase();
    const val = clean.slice(idx + 1).trim();
    if (key === 'user-agent') {
      currentAgents.push(val);
      if (!agentRules.has(val)) agentRules.set(val, { allow: [], disallow: [] });
    } else if ((key === 'allow' || key === 'disallow') && currentAgents.length > 0) {
      for (const agent of currentAgents) {
        if (!agentRules.has(agent)) agentRules.set(agent, { allow: [], disallow: [] });
        agentRules.get(agent)[key].push(val);
      }
    }
  }

  const allowedBots = [];
  const blockedBots = [];

  for (const bot of AI_CRAWLERS) {
    const matchKey = Array.from(agentRules.keys()).find((k) => k.toLowerCase() === bot.toLowerCase());
    if (matchKey) {
      const rules = agentRules.get(matchKey);
      if (rules.disallow.includes('/') && !rules.allow.includes('/')) {
        blockedBots.push(bot);
      } else if (rules.allow.includes('/') || rules.disallow.length === 0) {
        allowedBots.push(bot);
      }
    }
  }

  const wildcardRules = agentRules.get('*');
  const wildcardBlocksRoot = wildcardRules && wildcardRules.disallow.includes('/') && !wildcardRules.allow.includes('/');

  if (blockedBots.length > 0) {
    findings.push({
      severity: 'CRITICAL',
      code: 'AI_CRAWLERS_BLOCKED',
      target,
      detail: `robots.txt explicitly blocks ${blockedBots.join(', ')} with Disallow: /.`,
    });
  }

  let score = 0;
  if (allowedBots.length >= 3) {
    score = 10;
  } else if (allowedBots.length >= 1) {
    score = 6;
    findings.push({
      severity: 'WARN',
      code: 'AI_CRAWLERS_PARTIAL',
      target,
      detail: `Explicitly allowed: ${allowedBots.join(', ')}. Add Allow: / rules for all 4 (${AI_CRAWLERS.join(', ')}) (-4 pts).`,
    });
  } else if (!wildcardBlocksRoot) {
    score = 4;
    findings.push({
      severity: 'WARN',
      code: 'AI_CRAWLERS_IMPLICIT_ONLY',
      target,
      detail: 'No explicit AI crawler Allow directives found in robots.txt (-6 pts).',
    });
  } else {
    findings.push({
      severity: 'HIGH',
      code: 'ROBOTS_WILDCARD_BLOCK',
      target,
      detail: 'Wildcard Disallow: / blocks AI bots unless explicitly allowed (-10 pts).',
    });
  }

  return { score, max: 10, allowedBots, blockedBots, findings };
}

export function buildBadgeSnippets({ domain, theme = 'dark', style = 'pill' }) {
  const safeDomain = sanitizeDomain(domain) || 'useaitools.me';
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  const safeStyle = ['pill', 'flat', 'compact'].includes(style) ? style : 'pill';
  const height = safeStyle === 'compact' ? 22 : safeStyle === 'flat' ? 28 : 44;
  const badgeUrl = `${API_ORIGIN}/v1/badge/geo/${safeDomain}.svg?theme=${safeTheme}&style=${safeStyle}`;
  const targetUrl = `${TRACK_A_ORIGIN}/audit/?d=${encodeURIComponent(safeDomain)}`;
  const altText = `UseAITools.me Live GEO Score for ${safeDomain}`;

  return {
    badgeUrl,
    targetUrl,
    altText,
    theme: safeTheme,
    style: safeStyle,
    markdown: `[![${altText}](${badgeUrl})](${targetUrl})`,
    html: `<a href="${targetUrl}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="${altText}" height="${height}" /></a>`,
  };
}

export async function runLiveApiAudit(rawDomain, { theme = 'dark', style = 'pill', fetchImpl = fetch } = {}) {
  const domain = sanitizeDomain(rawDomain);
  if (!domain) {
    throw new Error('Provide a valid public domain (e.g. stripe.com).');
  }

  const quickEndpoint = `${API_ORIGIN}/v1/public/geo-quick-check?domain=${encodeURIComponent(domain)}`;
  const badgeEndpoint = `${API_ORIGIN}/v1/badge/embed?domain=${encodeURIComponent(domain)}&theme=${encodeURIComponent(theme)}&style=${encodeURIComponent(style)}`;

  const [quickRes, badgeRes] = await Promise.all([
    fetchImpl(quickEndpoint, { method: 'GET', headers: { Accept: 'application/json' } }),
    fetchImpl(badgeEndpoint, { method: 'GET', headers: { Accept: 'application/json' } }).catch(() => null),
  ]);

  const quickData = await quickRes.json().catch(() => ({}));
  if (!quickRes.ok || !quickData.ok) {
    throw new Error(quickData.message || quickData.error || `Live GEO API returned HTTP ${quickRes.status}`);
  }

  let badge = buildBadgeSnippets({ domain, theme, style });
  if (badgeRes && badgeRes.ok) {
    const badgeData = await badgeRes.json().catch(() => null);
    if (badgeData && badgeData.ok && badgeData.snippets) {
      badge = {
        badgeUrl: badgeData.badgeUrl || badge.badgeUrl,
        targetUrl: badgeData.targetUrl || badge.targetUrl,
        altText: badgeData.altText || badge.altText,
        theme,
        style,
        markdown: badgeData.snippets.markdown || badge.markdown,
        html: badgeData.snippets.html || badge.html,
      };
    }
  }

  return {
    mode: 'live-api',
    domain: quickData.domain || domain,
    score: quickData.score,
    grade: quickData.grade || gradeForScore(Number(quickData.score || 0)),
    checks: quickData.checks || {},
    gaps: Array.isArray(quickData.gaps) ? quickData.gaps : [],
    badge,
  };
}

async function fetchTextSafe(url, fetchImpl = fetch, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'llms-txt-geo-audit-cli/1.0 (+https://useaitools.me/audit/)' },
    });
    const text = res.ok ? await res.text() : '';
    return {
      ok: res.ok,
      status: res.status,
      contentType: res.headers ? String(res.headers.get('content-type') || '') : '',
      text,
    };
  } catch (err) {
    return { ok: false, status: 0, contentType: '', text: '', error: err && err.message ? err.message : 'fetch_failed' };
  } finally {
    clearTimeout(timer);
  }
}

export async function runDirectDomainAudit(rawDomain, { theme = 'dark', style = 'pill', fetchImpl = fetch } = {}) {
  const domain = sanitizeDomain(rawDomain);
  if (!domain) {
    throw new Error('Provide a valid public domain (e.g. stripe.com).');
  }
  const base = `https://${domain}`;
  const [llmsRes, llmsFullRes, homeRes, robotsRes] = await Promise.all([
    fetchTextSafe(`${base}/llms.txt`, fetchImpl),
    fetchTextSafe(`${base}/llms-full.txt`, fetchImpl),
    fetchTextSafe(`${base}/`, fetchImpl),
    fetchTextSafe(`${base}/robots.txt`, fetchImpl),
  ]);

  const llms = auditLlmsTxtContent(llmsRes.ok ? llmsRes.text : '', `${base}/llms.txt`, llmsRes.contentType);
  const llmsFull = auditLlmsFullContent(llmsFullRes.ok ? llmsFullRes.text : '', `${base}/llms-full.txt`, llmsFullRes.contentType);
  const html = auditHtmlJsonLdAndPricing(homeRes.ok ? homeRes.text : '', `${base}/`);
  const robots = auditRobotsTxtContent(robotsRes.ok ? robotsRes.text : '', `${base}/robots.txt`, robotsRes.contentType);

  const score = llms.score + llmsFull.score + html.schemaScore + html.pricingScore + robots.score;
  const findings = [...llms.findings, ...llmsFull.findings, ...html.findings, ...robots.findings];

  return {
    mode: 'direct-http',
    domain,
    score,
    grade: gradeForScore(score),
    checks: {
      llmsTxt: { score: llms.score, max: 30, soft404: llms.soft404, contentType: llmsRes.contentType || '' },
      llmsFullTxt: { score: llmsFull.score, max: 20, soft404: llmsFull.soft404 },
      jsonLdGraph: { score: html.schemaScore, max: 25, hasGraph: html.hasGraph, types: html.types },
      pricingSsr: { score: html.pricingScore, max: 15 },
      robotsTxt: { score: robots.score, max: 10, allowedBots: robots.allowedBots },
    },
    gaps: findings.map((f) => `[${f.severity}] ${f.code}: ${f.detail}`),
    findings,
    badge: buildBadgeSnippets({ domain, theme, style }),
  };
}

export function runLocalDirectoryAudit(rootDir, { domain = '', theme = 'dark', style = 'pill' } = {}) {
  const resolved = path.resolve(rootDir || '.');
  if (!fs.existsSync(resolved)) {
    throw new Error(`Directory not found: ${resolved}`);
  }

  const pickFirst = (candidates) => {
    for (const rel of candidates) {
      const abs = path.join(resolved, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
        return { rel, content: fs.readFileSync(abs, 'utf8') };
      }
    }
    return { rel: candidates[0], content: '' };
  };

  const llmsFile = pickFirst(['llms.txt', 'public/llms.txt', 'static/llms.txt']);
  const llmsFullFile = pickFirst(['llms-full.txt', 'public/llms-full.txt', 'static/llms-full.txt']);
  const robotsFile = pickFirst(['robots.txt', 'public/robots.txt', 'static/robots.txt']);

  const htmlCandidates = [
    'index.html',
    'public/index.html',
    'dist/index.html',
    'pricing.html',
    'app/layout.tsx',
    'src/app/layout.tsx',
    'src/pages/index.astro',
  ];
  let bestHtml = { schemaScore: 0, schemaMax: 25, pricingScore: 0, pricingMax: 15, hasGraph: false, types: [], findings: [] };
  let foundAnyHtml = false;
  let mergedHtmlFindings = [];

  for (const rel of htmlCandidates) {
    const abs = path.join(resolved, rel);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) continue;
    foundAnyHtml = true;
    const res = auditHtmlJsonLdAndPricing(fs.readFileSync(abs, 'utf8'), rel);
    if (res.schemaScore >= bestHtml.schemaScore && res.pricingScore >= bestHtml.pricingScore) {
      bestHtml = res;
    } else {
      if (res.schemaScore > bestHtml.schemaScore) bestHtml.schemaScore = res.schemaScore;
      if (res.pricingScore > bestHtml.pricingScore) bestHtml.pricingScore = res.pricingScore;
    }
    mergedHtmlFindings = bestHtml.findings;
  }

  if (!foundAnyHtml) {
    mergedHtmlFindings = [
      {
        severity: 'WARN',
        code: 'NO_HTML_ENTRY_FOUND',
        target: 'index.html',
        detail: 'No index.html / layout.tsx found in directory; run domain mode against your live URL to verify SSR schema & pricing.',
      },
    ];
  }

  const llms = auditLlmsTxtContent(llmsFile.content, llmsFile.rel);
  const llmsFull = auditLlmsFullContent(llmsFullFile.content, llmsFullFile.rel);
  const robots = auditRobotsTxtContent(robotsFile.content, robotsFile.rel);

  let inferredDomain = sanitizeDomain(domain);
  if (!inferredDomain) {
    const pkgPath = path.join(resolved, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        inferredDomain = sanitizeDomain(pkg.homepage || '');
      } catch {
        // ignore invalid package.json
      }
    }
  }
  const badgeDomain = inferredDomain || 'your-saas-domain.com';

  const score = llms.score + llmsFull.score + bestHtml.schemaScore + bestHtml.pricingScore + robots.score;
  const findings = [...llms.findings, ...llmsFull.findings, ...mergedHtmlFindings, ...robots.findings];

  return {
    mode: 'local-dir',
    directory: resolved,
    domain: badgeDomain,
    score,
    grade: gradeForScore(score),
    checks: {
      llmsTxt: { score: llms.score, max: 30, soft404: llms.soft404 },
      llmsFullTxt: { score: llmsFull.score, max: 20, soft404: llmsFull.soft404 },
      jsonLdGraph: { score: bestHtml.schemaScore, max: 25, hasGraph: bestHtml.hasGraph, types: bestHtml.types },
      pricingSsr: { score: bestHtml.pricingScore, max: 15 },
      robotsTxt: { score: robots.score, max: 10, allowedBots: robots.allowedBots },
    },
    gaps: findings.map((f) => `[${f.severity}] ${f.code}: ${f.detail}`),
    findings,
    badge: buildBadgeSnippets({ domain: badgeDomain, theme, style }),
  };
}

export function formatHumanReport(report) {
  const lines = [];
  lines.push(`llms-txt-geo-audit-cli v${CLI_VERSION} (${report.mode})`);
  lines.push(`Target: ${report.directory || report.domain}`);
  lines.push(`GEO Score: ${report.score}/100 (Grade ${report.grade})`);
  lines.push('');
  lines.push('5-Pillar Breakdown:');
  if (report.checks && report.checks.llmsTxt) {
    const ct = report.checks.llmsTxt.contentType ? ` [Content-Type: ${report.checks.llmsTxt.contentType}]` : '';
    lines.push(`  - llms.txt (Soft-404 check): ${report.checks.llmsTxt.score}/${report.checks.llmsTxt.max || 30}${ct}`);
  }
  if (report.checks && report.checks.llmsFullTxt) {
    lines.push(`  - llms-full.txt depth:       ${report.checks.llmsFullTxt.score}/${report.checks.llmsFullTxt.max || 20}`);
  }
  if (report.checks && report.checks.jsonLdGraph) {
    lines.push(`  - @graph JSON-LD schema:     ${report.checks.jsonLdGraph.score}/${report.checks.jsonLdGraph.max || 25}`);
  }
  if (report.checks && report.checks.pricingSsr) {
    lines.push(`  - SSR pricing visibility:    ${report.checks.pricingSsr.score}/${report.checks.pricingSsr.max || 15}`);
  }
  if (report.checks && report.checks.robotsTxt) {
    lines.push(`  - robots.txt AI crawlers:    ${report.checks.robotsTxt.score}/${report.checks.robotsTxt.max || 10}`);
  }

  if (report.gaps && report.gaps.length > 0) {
    lines.push('');
    lines.push(`Gaps & Fixes (${report.gaps.length}):`);
    for (const gap of report.gaps) {
      lines.push(`  * ${gap}`);
    }
  } else {
    lines.push('');
    lines.push('No major GEO gaps detected.');
  }

  if (report.badge) {
    lines.push('');
    lines.push('Dynamic Live GEO Score Badge Markdown (for README.md):');
    lines.push(`  ${report.badge.markdown}`);
  }

  lines.push('');
  lines.push(`Full Browser Audit:   ${AUDIT_HUB_URL}?d=${encodeURIComponent(report.domain || '')}`);
  lines.push(`Dynamic SVG Badges:   ${BADGES_HUB_URL}`);
  lines.push(`Priority Listing (2 business days): ${SUBMIT_FAST49_URL}`);
  lines.push(`Featured SaaS Slot:   ${SUBMIT_FEATURED199_URL}`);

  return lines.join('\n');
}

export function parseArgs(argv) {
  const opts = {
    domain: '',
    dir: '',
    direct: false,
    json: false,
    badgeOnly: false,
    theme: 'dark',
    style: 'pill',
    threshold: null,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '-v' || arg === '--version') opts.version = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--direct') opts.direct = true;
    else if (arg === '--badge') opts.badgeOnly = true;
    else if (arg === '--domain' && argv[i + 1]) opts.domain = argv[++i];
    else if (arg === '--dir' && argv[i + 1]) opts.dir = argv[++i];
    else if (arg === '--theme' && argv[i + 1]) opts.theme = argv[++i];
    else if (arg === '--style' && argv[i + 1]) opts.style = argv[++i];
    else if (arg === '--threshold' && argv[i + 1]) opts.threshold = Number(argv[++i]);
    else if (!arg.startsWith('-') && !opts.domain && !opts.dir) {
      if (arg === '.' || arg.includes('/') || arg.includes('\\')) {
        opts.dir = arg;
      } else {
        opts.domain = arg;
      }
    }
  }
  return opts;
}

export function getHelpText() {
  return [
    `llms-txt-geo-audit-cli v${CLI_VERSION}`,
    'Audit any SaaS domain or local web project for AI search readiness (GEO):',
    '  1. /llms.txt (including HTML Soft-404 trap detection) - 30 pts',
    '  2. /llms-full.txt deep context depth                   - 20 pts',
    '  3. @graph Schema.org JSON-LD entities                  - 25 pts',
    '  4. Server-rendered pricing visibility                  - 15 pts',
    '  5. robots.txt AI crawlers (GPTBot/Perplexity/Claude)   - 10 pts',
    '',
    'Usage:',
    '  llms-geo-audit <domain> [options]',
    '  llms-geo-audit --dir <path> [options]',
    '',
    'Options:',
    '  --domain <host>      SaaS domain to audit (e.g. stripe.com)',
    '  --dir <path>         Audit a local static/SSR site folder offline',
    '  --direct             Skip api.useaitools.me and fetch target domain directly',
    '  --badge              Print dynamic useaitools.me badge Markdown & HTML',
    '  --theme <dark|light> Badge theme (default: dark)',
    '  --style <pill|flat|compact> Badge style (default: pill)',
    '  --threshold <0-100>  Exit with code 1 if score is below threshold (for CI)',
    '  --json               Output machine-readable JSON',
    '  -h, --help           Show help',
    '  -v, --version        Show version',
    '',
    `Web Audit & Badges: ${AUDIT_HUB_URL} | ${BADGES_HUB_URL}`,
    `Priority Listing:   ${SUBMIT_FAST49_URL}`,
  ].join('\n');
}

export async function runCli(argv, io = {}) {
  const stdout = io.stdout || ((msg) => process.stdout.write(`${msg}\n`));
  const stderr = io.stderr || ((msg) => process.stderr.write(`${msg}\n`));
  const fetchImpl = io.fetchImpl || fetch;
  const opts = parseArgs(argv);

  if (opts.help) {
    stdout(getHelpText());
    return 0;
  }
  if (opts.version) {
    stdout(CLI_VERSION);
    return 0;
  }
  if (!opts.domain && !opts.dir) {
    stderr(getHelpText());
    return 2;
  }

  let report;
  if (opts.dir) {
    report = runLocalDirectoryAudit(opts.dir, {
      domain: opts.domain,
      theme: opts.theme,
      style: opts.style,
    });
  } else if (opts.direct) {
    report = await runDirectDomainAudit(opts.domain, {
      theme: opts.theme,
      style: opts.style,
      fetchImpl,
    });
  } else {
    try {
      report = await runLiveApiAudit(opts.domain, {
        theme: opts.theme,
        style: opts.style,
        fetchImpl,
      });
    } catch {
      report = await runDirectDomainAudit(opts.domain, {
        theme: opts.theme,
        style: opts.style,
        fetchImpl,
      });
    }
  }

  if (opts.badgeOnly) {
    if (opts.json) {
      stdout(JSON.stringify(report.badge, null, 2));
    } else {
      stdout(`Markdown:\n${report.badge.markdown}\n\nHTML:\n${report.badge.html}`);
    }
  } else if (opts.json) {
    stdout(JSON.stringify(report, null, 2));
  } else {
    stdout(formatHumanReport(report));
  }

  if (opts.threshold !== null && Number.isFinite(opts.threshold) && report.score < opts.threshold) {
    return 1;
  }
  return 0;
}

const isEntrypoint = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntrypoint) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      process.stderr.write(`Error: ${err && err.message ? err.message : String(err)}\n`);
      process.exitCode = 1;
    });
}
