# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start       # Run server (port 4567)
npm run dev     # Run with file watch (auto-restart on changes)
```

No build step, no tests, no lint configured.

## Architecture

Single-purpose web app for Japanese office workers: upload an Outlook calendar PDF → Claude AI extracts "office commute days" → calculate/export expense reports as Excel.

**Stack:** Express.js backend + vanilla JS frontend (no framework, no build tool) + Anthropic Claude API for PDF vision analysis.

**Request flow:**
1. `public/index.html` — user uploads PDF, frontend converts it to base64
2. Frontend POSTs `{ pdfBase64, month, keyword }` to `POST /api/analyze`
3. `server.js` sends the PDF as a document to Claude (`claude-opus-4-5`) with a structured prompt
4. Claude returns `{ move_days: [{date, event_detail, confidence}], total_count, notes }`
5. Frontend renders results in a table + mini calendar, then exports to Excel via XLSX CDN library

**Key constraints:**
- JSON body limit is 20MB to accommodate base64-encoded PDFs
- No file upload middleware (Multer was removed; base64 JSON is used instead)
- `ANTHROPIC_API_KEY` must be set in `.env`; default port is 4567

**Files:**
- `server.js` — entire backend (69 lines): static serving, one API endpoint, Claude call
- `public/index.html` — entire frontend (510 lines): UI, base64 conversion, Excel export
