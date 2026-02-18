---
name: youtube-curation-refresh
description: Refresh InsightTube KR's YouTube curation dataset by running the local yt-dlp pipeline and validating that each category has 20 videos. Use when updating video recommendations or verifying freshness/quality of the platform data.
---

# YouTube Curation Refresh

## Workflow

1. Run the collector:

```bash
npm run fetch:videos
```

2. (Optional) Enrich Korean localization via Gemini:

```bash
export GEMINI_MODEL="gemini-3-flash-preview"
export GEMINI_API_KEY="YOUR_KEY"
npm run enrich:gemini
```

3. Validate category counts (must be 20 each):

```bash
node -e "const d=require('./src/data/videos.json'); console.log(d.categories.map(c=>`${c.id}:${d.videosByCategory[c.id].length}`).join('\n'));"
```

4. Build to confirm no runtime/type issues:

```bash
npm run build
```

## Quality rules

- Keep all categories (`ai`, `coding`, `design`, `startup`, `planning`, `marketing`) at exactly 20 videos each.
- Prefer verified channels and high view count videos; avoid short-form clips under 2 minutes.
- Keep Korean-first UX: all UI labels remain Korean even when video titles are English.
