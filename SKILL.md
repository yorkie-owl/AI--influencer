---
name: my-daily-digest
description: Personal daily digest automation. Manages a custom list of followed AI builders and fetches their daily content, summarizing it via LLM and pushing to Feishu.
---

# My Daily Digest

This skill maintains a personalized follow-list (`sources.json`) and runs daily extracts.

## The `/follow them` Protocol

**FOR THE AI ASSISTANT**:
Whenever the user says `/follow them [Name or URL]`, you MUST perform the following workflow:

1. **Understand who the user means**: If they just give a name, use the `search_web` tool or guess the X handler, and present the profile to the user to confirm.
2. **Update sources**: Once confirmed, use `replace_file_content` or write to `sources.json` to append the new user to the `x_bloggers` array (or `youtube_channels` if applicable).
3. **Notify User**: Let them know it has been added successfully. Keep it conversational.

Example command:
User: `/follow them Naval`
AI: Searching for Naval's X handle... Found @naval. Adding `{"name": "Naval Ravikant", "username": "naval"}` to `sources.json`. Done!

## Scheduling

This digest is intended to run as a macOS `cron` job. 

To run it manually:
```bash
cd /Users/yorkie/Documents/Global-AI-Skills/my-daily-digest
bun run index.ts
```

## Logs & Outputs
- `raw_timeline.md`: Saves the raw markdown output of all scraped tweets.
- `daily_summary.md`: Saves the AI-generated digest.
- Push to Feishu Webhook.
