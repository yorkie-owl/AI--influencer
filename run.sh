#!/bin/bash

# Load environment variables if you have them globally
# source ~/.zshrc

# OR Set them directly here for cron
# --- Configuration ---
# You can set these keys in your shell profile (~/.zshrc) 
# or a .env file (if using a dotenv loader)
export GEMINI_API_KEY="${GEMINI_API_KEY}"
export DOUBAO_API_KEY="${DOUBAO_API_KEY}"
export DOUBAO_MODEL="${DOUBAO_MODEL}"
export FEISHU_WEBHOOK_URL="${FEISHU_WEBHOOK_URL}"

# Ensure bung/node is in PATH
export PATH="$HOME/.bun/bin:/usr/local/bin:$PATH"

cd /Users/yorkie/Documents/Global-AI-Skills/my-daily-digest
bun run index.ts >> execution.log 2>&1
