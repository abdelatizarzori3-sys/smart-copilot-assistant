import { neon } from "@neondatabase/serverless";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const maxDuration = 30;
type ChatMessage = { role: "user" | "assistant"; content: string };
export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.AI_GATEWAY_API_KEY;
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
    if (!apiKey) return NextResponse.json({ error: "The AI provider is not connected yet. Add AI_GATEWAY_API_KEY in Vercel to activate live answers." }, { status: 503 });
    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
    if (!messages.length || messages.length > 16) return NextResponse.json({ error: "Send between 1 and 16 messages." }, { status: 400 });
    if (messages.some(m => !["user","assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 12000)) return NextResponse.json({ error: "Invalid message format." }, { status: 400 });
    const last = messages[messages.length - 1];
    if (last.role !== "user" || !last.content.trim()) return NextResponse.json({ error: "The last message must be a non-empty user message." }, { status: 400 });
    const model = process.env.AI_MODEL || "moonshotai/kimi-k2.5";
    const upstream = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages: [{ role: "system", content: "You are ONE AI, a capable, careful, multilingual assistant. Reply in the language used by the user. Be honest about limitations and never claim external actions were completed unless verified." }, ...messages], temperature: 0.6, max_tokens: 1200 }),
      signal: AbortSignal.timeout(25000)
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return NextResponse.json({ error: payload?.error?.message || "The AI provider could not complete this request." }, { status: upstream.status >= 500 ? 502 : 400 });
    const answer = payload?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return NextResponse.json({ error: "The AI provider returned an empty answer." }, { status: 502 });
    const sql = neon(databaseUrl);
    const conversationId = typeof body.conversationId === "string" && /^[0-9a-f-]{36}$/i.test(body.conversationId) ? body.conversationId : null;
    let id = conversationId;
    if (id) {
      const found = await sql`SELECT id FROM conversations WHERE id = ${id}::uuid LIMIT 1`;
      if (!found.length) id = null;
    }
    if (!id) {
      const title = last.content.trim().slice(0, 72) || "New conversation";
      const rows = await sql`INSERT INTO conversations (title) VALUES (${title}) RETURNING id`;
      id = String(rows[0].id);
    }
    await sql`INSERT INTO messages (conversation_id, role, content, model) VALUES (${id}::uuid, 'user', ${last.content.trim()}, ${model}), (${id}::uuid, 'assistant', ${answer}, ${model})`;
    await sql`UPDATE conversations SET updated_at = NOW() WHERE id = ${id}::uuid`;
    return NextResponse.json({ answer, conversationId: id, model });
  } catch (error) {
    console.error("ONE AI chat error", error);
    return NextResponse.json({ error: "A temporary server error occurred. Please try again." }, { status: 500 });
  }
}
