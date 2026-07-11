import { Anthropic } from "@anthropic-ai/sdk";
import { KNOWLEDGE } from "./persona";

// Force Vercel to use the Edge Runtime for unbuffered streaming
export const runtime = "edge";
// Allow the stream up to 30 seconds to complete processing
export const maxDuration = 30;

// Initialize the Anthropic Client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "",
});

export async function POST(req: Request) {
  try {
    const { messages, mode } = await req.json();
    const modeContext = mode ? `\n\nActive Interaction Mode: ${mode}. Adjust your tone accordingly.` : "";

    // Open a streaming connection to Anthropic Claude
    const stream = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      system: `You are the digital twin of Archishman Choudhury. Use this knowledge base to answer queries authentically:\n\n${KNOWLEDGE}${modeContext}`,
      messages: messages,
      stream: true, // Crucial for line-by-line processing
    });

    // Create a client-side text stream encoder
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            // Intercept text update frames
            if (chunk.type === "content_block_delta" && chunk.delta && "text" in chunk.delta) {
              const line = JSON.stringify({ type: "delta", text: chunk.delta.text }) + "\n";
              controller.enqueue(encoder.encode(line));
            }
          }

          // Generate contextual follow-up button suggestions at the end
          const defaultFollowups = [
            "Tell me about your marketing experience.",
            "Show me your creative portfolio.",
            "Why should we hop on an interview call?"
          ];
          
          const finalLine = JSON.stringify({ type: "done", followups: defaultFollowups }) + "\n";
          controller.enqueue(encoder.encode(finalLine));
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readableStream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });

  } catch (error: any) {
    console.error("API Error:", error);
    return new Response(JSON.stringify({ type: "error", message: error.message }), { 
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}