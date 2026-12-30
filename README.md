# What is llms-txt-geo-audit-cli?

Zero-dependency Node.js CLI to audit any SaaS domain or local web project for **AI Search & GEO readiness** across 5 scoring pillars (100 points total), catch `llms.txt` HTML Soft-404 traps (`Content-Type: text/html`), inspect unified `@graph` JSON-LD schema, verify SSR pricing, check `robots.txt` AI crawler rules (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`), and generate a live **UseAITools.me Verified GEO Badge** for your `README.md` or footer.

```bash
npx --yes llms-txt-geo-audit-cli stripe.com
```

**Companion Web Auditor**: [useaitools.me/audit/](https://useaitools.me/audit/)

## Why Audit `llms.txt` and `@graph` JSON-LD?

1. **The SPA Soft-404 Trap**: Modern frameworks (Next.js, Vercel, Netlify, Vite) often serve `index.html` (`<!doctype html>...`) with HTTP `200 OK` on `/llms.txt` when the static file is missing. AI retrieval crawlers discard HTML responses silently.
2. **Fragmented Schema vs `@graph`**: Disconnected JSON-LD blocks confuse answer engines. Linking `Organization`, `SoftwareApplication`, `Offer`, and `FAQPage` inside one unified `@graph` array improves entity grounding.
3. **Client-Side Pricing Blindness**: If your pricing only appears after client-side JavaScript hydration, AI agents cite competitor pricing pages instead of yours.

## Quick Start

Requires **Node.js 18+** (`npm` zero dependencies).

```bash
# Run directly against a live SaaS domain
npx llms-txt-geo-audit-cli stripe.com

# Audit using direct HTTP checks (skip live API cache)
node cli.mjs example.com --direct

# Audit a local build/public folder in CI and enforce minimum score 75
node cli.mjs --dir ./public --threshold 75

# Output Markdown + HTML snippet for your live SVG GEO score badge
node cli.mjs yoursaas.com --badge --theme dark --style pill

# Machine-readable JSON output
node cli.mjs yoursaas.com --json
```

## 5-Pillar 100-Point Rubric

| Pillar | Weight | What It Verifies |
| --- | --- | --- |
| `llms.txt` | 30 pts | Plain-text Markdown (no HTML Soft-404), `# H1`, `> summary`, `## sections`, >=3 HTTPS links |
| `llms-full.txt` | 20 pts | Plain-text expanded docs context (>=800 chars, no HTML Soft-404) |
| `@graph` JSON-LD | 25 pts | Valid `application/ld+json` with unified `@graph` + `SoftwareApplication` / `Organization` / `FAQPage` |
| SSR Pricing | 15 pts | Machine-readable pricing (`$`/`EUR`/`Free tier`), billing cadence, Schema.org `Offer` |
| `robots.txt` AI Bots | 10 pts | Explicit `Allow: /` rules for `GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot` |

## Dynamic Verified GEO Badge

Embed a live-updating SVG score badge in your SaaS `README.md` or marketing site:

```markdown
[![Verified on UseAITools.me - Live GEO Score](https://api.useaitools.me/v1/badge/geo/useaitools.me.svg?theme=dark&style=pill)](https://useaitools.me/audit/?d=useaitools.me)
```

Browse themes (`dark`, `light`) and styles (`pill`, `flat`, `compact`) at [useaitools.me/badges/](https://useaitools.me/badges/).

## Web Audit & Priority SaaS Directory Submission

- **Interactive Browser Audit**: [useaitools.me/audit/](https://useaitools.me/audit/)
- **48-Hour Priority Listing ($49)**: [Submit your AI/SaaS product for Fast-Track Review](https://useaitools.me/submit/?tier=fast49&utm_source=github&utm_medium=cli&utm_campaign=llms_geo_cli)
- **Featured Monthly Placement ($199/mo)**: [Featured GEO-Verified SaaS Slot](https://useaitools.me/submit/?tier=featured199&utm_source=github&utm_medium=cli&utm_campaign=llms_geo_cli)

## License

MIT
