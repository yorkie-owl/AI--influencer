import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = "AIzaSyCKA8Ik9IOgKWfgtGOYCQPsLDU5uRoca9s";
const genAI = new GoogleGenerativeAI(apiKey);

const models = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-pro", "gemini-2.0-flash", "gemini-2.5-flash"];

async function main() {
    for (const m of models) {
        try {
            const model = genAI.getGenerativeModel({ model: m });
            await model.generateContent("Hello");
            console.log(`Success with model: ${m}`);
            return;
        } catch (e: any) {
            console.log(`Failed with model: ${m} - ${e.message.split('\n')[0]}`);
        }
    }
}
main();
