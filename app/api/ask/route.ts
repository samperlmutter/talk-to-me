import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/gemini/embeddings";
import { answerQuestion } from "@/lib/gemini/ask";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { query, note_id } = await request.json();

    if (!query || typeof query !== "string") {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 });
    }

    // Generate embedding for the query
    const queryEmbedding = await generateEmbedding(query);

    // Build the SQL query for vector similarity search
    let sqlQuery = supabase
      .from("messages")
      .select(`
        *,
        notes!inner (*)
      `)
      .eq("user_id", user.id);

    // If searching within a specific note
    if (note_id) {
      sqlQuery = sqlQuery.eq("note_id", note_id);
    }

    const { data: messages, error: searchError } = await sqlQuery;

    if (searchError) throw searchError;

    if (!messages || messages.length === 0) {
      return NextResponse.json({
        answer: "I don't have any notes to answer this question.",
        citations: [],
      });
    }

    // Calculate similarity scores and get top results
    const relevantContext = messages
      .filter((msg: any) => msg.embedding)
      .map((msg: any) => {
        const similarity = cosineSimilarity(queryEmbedding, msg.embedding);
        return {
          message: {
            id: msg.id,
            note_id: msg.note_id,
            user_id: msg.user_id,
            content: msg.content,
            created_at: msg.created_at,
            updated_at: msg.updated_at,
          },
          note: msg.notes,
          similarity,
        };
      })
      .filter((result) => result.similarity > 0.7)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 10);

    if (relevantContext.length === 0) {
      return NextResponse.json({
        answer: "I couldn't find relevant information in your notes to answer this question.",
        citations: [],
      });
    }

    // Generate answer using AI
    const result = await answerQuestion(query, relevantContext);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Ask API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error("Vectors must have the same length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
