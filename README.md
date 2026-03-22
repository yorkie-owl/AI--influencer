# 🚀 AI Influencer Daily Digest

> Automatically fetch, summarize, and push the daily highlights from your favorite AI Builders on X (Twitter).

[![Bun](https://img.shields.io/badge/Bun-000?style=for-the-badge&logo=bun&logoColor=white)](https://bun.sh)
[![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)](https://playwright.dev)

## 🌟 Key Features

- **Automated Scraping**: Periodically retrieves tweets from a custom list of X influencers.
- **Smart Filtering**: Only processes tweets from the last 24 hours to keep the digest fresh.
- **Dual-AI Summarization**: 
  - **Primary**: Doubao (Volcengine Ark) - Optimized for high-quality technical Chinese summaries.
  - **Fallback**: Google Gemini 2.0 Flash - Ensuring 100% availability even with rate limits.
- **Feishu Push**: Real-time delivery of the executive summary to your Feishu group via Webhook.
- **Dynamic Follow List**: Easily add or remove followers via `sources.json`.

## 📦 Getting Started

### 1. Prerequisites
- [Bun](https://bun.sh) runtime installed.
- **X (Twitter) Cookies**: Ensure you have valid X cookies exported. The project leverages the cookie-loading logic from the `baoyu` toolkit.

### 2. Configuration

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` and fill in your keys:
- `DOUBAO_API_KEY` & `DOUBAO_MODEL` (Endpoint ID)
- `GEMINI_API_KEY`
- `FEISHU_WEBHOOK_URL`

### 3. Customize Your List
Edit `sources.json` to add the influencers you want to follow:
```json
{
  "x_bloggers": [
    { "name": "Andrej Karpathy", "username": "karpathy" },
    { "name": "Sam Altman", "username": "sama" }
  ]
}
```

### 4. Run the Digest
```bash
bun run index.ts
```
*Or use the provided `run.sh` for cron jobs.*

## 🤖 AI Summarization Logic
The system prioritizes **Doubao** for the best technical insights. If the Doubao API fails or reaches quota, it seamlessly falls back to **Gemini 2.0 Flash**.

---
*Created with ❤️ by yorkie-owl*
