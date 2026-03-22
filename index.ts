import { chromium } from "playwright";
import { loadXCookies } from "../baoyu-danger-x-to-markdown/scripts/cookies.ts";
import { tweetToMarkdown } from "../baoyu-danger-x-to-markdown/scripts/tweet-to-markdown.ts";
import fs from "fs";
import { resolve } from "path";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SOURCES_FILE = resolve(__dirname, "sources.json");
const FEISHU_WEBHOOK_URL = process.env.FEISHU_WEBHOOK_URL;

interface SourceConfig {
    x_bloggers: Array<{ name: string; username: string }>;
    youtube_channels: Array<{ name: string; url: string }>;
}

async function sendToFeishu(markdownText: string) {
    if (!FEISHU_WEBHOOK_URL) return;

    const payload = {
        msg_type: "interactive",
        card: {
            config: { wide_screen_mode: true },
            header: {
                title: { content: "AI Builders 日报总结", tag: "plain_text" },
                template: "blue"
            },
            elements: [
                {
                    tag: "markdown",
                    content: markdownText
                }
            ]
        }
    };

    try {
        const res = await fetch(FEISHU_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        console.log("Feishu notification pushed! Status:", res.status);
    } catch (err) {
        console.error("Failed to push Feishu webhook:", err);
    }
}

async function main() {
    const configContent = fs.readFileSync(SOURCES_FILE, "utf8");
    const sources: SourceConfig = JSON.parse(configContent);

    console.log("Loading Chrome cookies for X...");
    const cookieMap = await loadXCookies((msg) => console.log(msg));
    const cookies = Object.entries(cookieMap).map(([name, value]) => ({
        name, value, domain: ".x.com", path: "/",
    }));

    console.log("Launching playwright to scrape X profiles...");
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    await context.addCookies(cookies);
    const page = await context.newPage();

    let combinedMarkdown = "";
    let totalFetched = 0;

    // Formal run: process all bloggers
    for (const blogger of sources.x_bloggers) {
        console.log(`\nNavigating to @${blogger.username}...`);
        try {
            await page.goto(`https://x.com/${blogger.username}`, { waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => { });
            await page.waitForTimeout(2000);
            await page.waitForSelector("article", { timeout: 10000 }).catch(() => { });

            const tweetLinks = await page.evaluate((username) => {
                const articles = Array.from(document.querySelectorAll('article'));
                const links: string[] = [];
                const now = new Date();

                for (const article of articles) {
                    const timeEl = article.querySelector('time');
                    if (!timeEl) continue;

                    const dateStr = timeEl.getAttribute('datetime');
                    if (!dateStr) continue;

                    const tweetDate = new Date(dateStr);
                    const hoursDiff = (now.getTime() - tweetDate.getTime()) / (1000 * 60 * 60);

                    // Formal: 24h limit
                    if (hoursDiff <= 24) {
                        const anchors = Array.from(article.querySelectorAll('a[href*="/status/"]'));
                        for (const a of anchors) {
                            const href = a.getAttribute("href");
                            if (href && href.match(new RegExp(`^/${username}/status/\\d+$`, "i")) && !href.includes("/photo") && !href.includes("/video")) {
                                const cleanUrl = "https://x.com" + href.split("?")[0];
                                if (!links.includes(cleanUrl)) links.push(cleanUrl);
                            }
                        }
                    }
                }
                return links.slice(0, 5);
            }, blogger.username.toLowerCase());

            console.log(`Found ${tweetLinks.length} recent top tweets for @${blogger.username}. Fetching Content...`);

            for (const url of tweetLinks) {
                try {
                    const md = await tweetToMarkdown(url, { log: () => { } });
                    if (md.trim()) {
                        combinedMarkdown += `\n### [${blogger.name} (@${blogger.username})](${url})\n${md}\n---\n`;
                        totalFetched++;
                    }
                } catch (e: any) {
                    console.error(`  - Failed to fetch markdown: ${url} | Error: ${e.message || String(e)}`);
                }
            }
        } catch (e) {
            console.error(`Failed loading profile @${blogger.username}`, e);
        }
    }

    await browser.close();

    if (totalFetched === 0) {
        console.log("No tweets found. Exiting early.");
        return;
    }

    const rawPath = resolve(__dirname, "raw_timeline.md");
    fs.writeFileSync(rawPath, combinedMarkdown, "utf8");
    console.log(`\nSaved raw tweets to ${rawPath}`);

    const prompt = `你是全球顶级的创投合伙人与极客工程师。请阅读我重点关注的这些科技、AI行业领袖过去 24 小时发布的核心推文合集。
请你帮我做一份“每日高光总结”。
要求：
1. 提炼出核心的商业启发、AI认知、开源项目或有趣的产品亮点。
2. 按照内容主题进行分类，并在每条点位后面加上（原文作者链接）。
3. 使用专业的中文撰写。如果原文提到某些专业术语，保留英文。

推文内容如下：
${combinedMarkdown}`;

    let summary = "";

    // Prioritize Doubao
    const doubaoKey = process.env.DOUBAO_API_KEY;
    if (doubaoKey) {
        console.log("Trying Doubao as primary AI...");
        try {
            const doubaoModel = process.env.DOUBAO_MODEL || "ep-doubao-pro-32k";
            const res = await fetch("https://ark.cn-beijing.volces.com/api/v3/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${doubaoKey}`
                },
                body: JSON.stringify({
                    model: doubaoModel,
                    messages: [
                        { role: "system", content: "你是全球顶级的创投合伙人与极客工程师。请完成我的“每日高光总结”提取任务。" },
                        { role: "user", content: prompt }
                    ]
                })
            });

            if (res.ok) {
                const data: any = await res.json();
                if (data?.choices?.[0]?.message?.content) {
                    summary = data.choices[0].message.content;
                    console.log("Doubao summary generated!");
                }
            } else {
                const errText = await res.text();
                console.warn(`Doubao API Error: [${res.status}] ${errText}. Falling back to Gemini...`);
            }
        } catch (doubaoErr: any) {
            console.warn("Doubao API failed:", doubaoErr.message, ". Falling back to Gemini...");
        }
    }

    // Fallback to Gemini if summary is still empty
    if (!summary) {
        const geminiKey = process.env.GEMINI_API_KEY;
        if (geminiKey) {
            console.log("Summarizing with Gemini AI...");
            try {
                const genAI = new GoogleGenerativeAI(geminiKey);
                const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
                const result = await model.generateContent(prompt);
                summary = result.response.text() || "Summarization failed.";
            } catch (err: any) {
                console.error("Gemini AI also failed:", err.message);
            }
        }
    }

    if (!summary) {
        console.log("All AI providers failed. Exiting.");
        return;
    }

    try {
        const summaryPath = resolve(__dirname, "daily_summary.md");
        fs.writeFileSync(summaryPath, summary, "utf8");

        console.log(`\nSummary saved to ${summaryPath}\nPushing to Feishu...`);
        await sendToFeishu(summary);
    } catch (err) {
        console.error("Failed to save or push summary:", err);
    }
}

function tweetLinksOnly(md: string) {
    return md.split("---").map(chunk => {
        const match = chunk.match(/### \[.*?\]\((.*?)\)/);
        return match ? `- <a href="${match[1]}">查看推文</a>` : "";
    }).join("\n");
}

main().catch(console.error);