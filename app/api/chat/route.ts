import { Anthropic } from "@anthropic-ai/sdk";
import { KNOWLEDGE } from "./persona"; 

// Initialize the Anthropic Client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "",
});

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    // Send the conversation to Claude, appending the knowledge base as context
    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      system: `You are the digital twin of Archishman Choudhury. Use this knowledge base to answer queries authentically:\n\n${KNOWLEDGE}`,
      messages: messages,
    });

   return new Response(JSON.stringify({ text: (response.content[0] as any).text }), {
  status: 200,
  headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("API Error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}