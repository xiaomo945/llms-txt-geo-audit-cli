/**
 * Type declarations for llms-txt-geo-audit-cli (Track A: https://useaitools.me/audit/).
 */
export declare const CLI_VERSION: string;
export declare const TRACK_A_ORIGIN: string;
export declare const API_ORIGIN: string;
export declare const AUDIT_HUB_URL: string;
export declare const BADGES_HUB_URL: string;
export declare const AI_CRAWLERS: readonly string[];

export interface AuditCheckResult {
  passed: boolean;
  score: number;
  maxScore: number;
  [key: string]: unknown;
}

export interface BadgeSnippets {
  markdown: string;
  html: string;
  badgeUrl: string;
  auditUrl: string;
}

export interface AuditOptions {
  theme?: string;
  style?: string;
  fetchImpl?: typeof fetch;
}

export interface LocalAuditOptions {
  domain?: string;
  theme?: string;
  style?: string;
}

export interface CliIo {
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
  fetchImpl?: typeof fetch;
}

export declare function sanitizeDomain(raw: string): string;
export declare function gradeForScore(score: number): string;
export declare function isHtmlSoft404(text: string, contentType?: string): boolean;
export declare function auditLlmsTxtContent(raw: string, target?: string, contentType?: string): Record<string, unknown>;
export declare function auditLlmsFullContent(raw: string, target?: string, contentType?: string): Record<string, unknown>;
export declare function extractJsonLdBlocks(html: string): Record<string, unknown>[];
export declare function auditHtmlJsonLdAndPricing(html: string, target?: string): Record<string, unknown>;
export declare function auditRobotsTxtContent(raw: string, target?: string, contentType?: string): Record<string, unknown>;
export declare function buildBadgeSnippets(opts: { domain: string; theme?: string; style?: string }): BadgeSnippets;
export declare function runLiveApiAudit(rawDomain: string, opts?: AuditOptions): Promise<Record<string, unknown>>;
export declare function runDirectDomainAudit(rawDomain: string, opts?: AuditOptions): Promise<Record<string, unknown>>;
export declare function runLocalDirectoryAudit(rootDir: string, opts?: LocalAuditOptions): Record<string, unknown>;
export declare function formatHumanReport(report: Record<string, unknown>): string;
export declare function parseArgs(argv: string[]): Record<string, unknown>;
export declare function getHelpText(): string;
export declare function runCli(argv: string[], io?: CliIo): Promise<number>;
