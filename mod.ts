/**
 * Zero-dependency LLMs.txt, @graph JSON-LD, and AI crawler GEO auditor.
 *
 * Companion web auditor: https://useaitools.me/audit/
 * Voluntary live score badges: https://useaitools.me/badges/
 *
 * @module
 */

// @ts-types="./cli.d.ts"
import * as cli from './cli.mjs';

export type {
  AuditCheckResult,
  AuditOptions,
  BadgeSnippets,
  CliIo,
  LocalAuditOptions,
} from './cli.d.ts';

/** Current CLI and library version. */
export const CLI_VERSION: string = cli.CLI_VERSION;
/** Canonical UseAITools.me origin. */
export const TRACK_A_ORIGIN: string = cli.TRACK_A_ORIGIN;
/** Public GEO audit API origin. */
export const API_ORIGIN: string = cli.API_ORIGIN;
/** Interactive web GEO auditor URL. */
export const AUDIT_HUB_URL: string = cli.AUDIT_HUB_URL;
/** Voluntary live GEO badge generator URL. */
export const BADGES_HUB_URL: string = cli.BADGES_HUB_URL;
/** Audited AI crawler user-agents. */
export const AI_CRAWLERS: readonly string[] = cli.AI_CRAWLERS;

/** Normalize and validate a public domain name, rejecting private or local hosts. */
export function sanitizeDomain(raw: string): string {
  return cli.sanitizeDomain(raw);
}

/** Map a numeric 0-100 GEO score to its letter grade. */
export function gradeForScore(score: number): string {
  return cli.gradeForScore(score);
}

/** Detect SPA HTML Soft-404 responses returned with HTTP 200 on text endpoints. */
export function isHtmlSoft404(text: string, contentType = ''): boolean {
  return cli.isHtmlSoft404(text, contentType);
}

/** Audit raw /llms.txt content for Markdown structure and Soft-404 traps. */
export function auditLlmsTxtContent(raw: string, target = 'llms.txt', contentType = ''): Record<string, unknown> {
  return cli.auditLlmsTxtContent(raw, target, contentType);
}

/** Audit raw /llms-full.txt content for completeness and Soft-404 traps. */
export function auditLlmsFullContent(raw: string, target = 'llms-full.txt', contentType = ''): Record<string, unknown> {
  return cli.auditLlmsFullContent(raw, target, contentType);
}

/** Extract JSON-LD blocks from an HTML document. */
export function extractJsonLdBlocks(html: string): Record<string, unknown>[] {
  return cli.extractJsonLdBlocks(html);
}

/** Audit HTML for unified @graph JSON-LD schema and SSR pricing signals. */
export function auditHtmlJsonLdAndPricing(html: string, target = 'index.html'): Record<string, unknown> {
  return cli.auditHtmlJsonLdAndPricing(html, target);
}

/** Audit robots.txt directives for major AI retrieval crawlers. */
export function auditRobotsTxtContent(raw: string, target = 'robots.txt', contentType = ''): Record<string, unknown> {
  return cli.auditRobotsTxtContent(raw, target, contentType);
}

/** Build voluntary Markdown and HTML badge snippets for a domain. */
export function buildBadgeSnippets(opts: { domain: string; theme?: string; style?: string }): cli.BadgeSnippets {
  return cli.buildBadgeSnippets(opts);
}

/** Run a live GEO audit through the public UseAITools.me audit API. */
export function runLiveApiAudit(rawDomain: string, opts?: cli.AuditOptions): Promise<Record<string, unknown>> {
  return cli.runLiveApiAudit(rawDomain, opts);
}

/** Run a direct domain audit from the local machine without calling the web API. */
export function runDirectDomainAudit(rawDomain: string, opts?: cli.AuditOptions): Promise<Record<string, unknown>> {
  return cli.runDirectDomainAudit(rawDomain, opts);
}

/** Audit a local build output directory for llms.txt, robots.txt, and JSON-LD. */
export function runLocalDirectoryAudit(rootDir: string, opts?: cli.LocalAuditOptions): Record<string, unknown> {
  return cli.runLocalDirectoryAudit(rootDir, opts);
}

/** Format an audit report object for terminal output. */
export function formatHumanReport(report: Record<string, unknown>): string {
  return cli.formatHumanReport(report);
}

/** Parse CLI flags and positional arguments. */
export function parseArgs(argv: string[]): Record<string, unknown> {
  return cli.parseArgs(argv);
}

/** Return CLI usage instructions. */
export function getHelpText(): string {
  return cli.getHelpText();
}

/** Run the CLI entrypoint programmatically. */
export function runCli(argv: string[], io?: cli.CliIo): Promise<number> {
  return cli.runCli(argv, io);
}
