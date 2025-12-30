import { textModel } from "./client";
import { CategorizationResult } from "@/types";
import { Note, Message } from "@/types";

export async function categorizeMessage(
  messageContent: string,
  recentNotes: Array<Note & { messages: Message[] }>
): Promise<CategorizationResult> {
  if (recentNotes.length === 0) {
    return {
      match_note_id: null,
      confidence: 0,
      reasoning: "No existing notes to match against"
    };
  }

  const notesContext = recentNotes
    .map((note) => {
      const recentMessages = note.messages
        .slice(-3)
        .map((m) => `- ${m.content}`)
        .join("\n");
      return `Note ID: ${note.id}\nTitle: ${note.title}\nSummary: ${note.summary || "N/A"}\nRecent messages:\n${recentMessages}`;
    })
    .join("\n\n");

  const prompt = `You are categorizing a new thought/message into existing notes.

User's new message:
"""
${messageContent}
"""

Existing notes with recent messages:
${notesContext}

Respond with JSON:
{
  "match_note_id": "uuid" | null,
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}

Return null for match_note_id if this thought doesn't clearly belong to any existing note.
Consider: topic similarity, project continuity, thematic connection.
Threshold: Only match if confidence > 0.7`;

  try {
    const result = await textModel.generateContent(prompt);
    const response = result.response.text();

    // Extract JSON from markdown code block if present
    const jsonMatch = response.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) ||
                      response.match(/(\{[\s\S]*\})/);

    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[1]) as CategorizationResult;
    return parsed;
  } catch (error) {
    console.error("Error categorizing message:", error);
    return {
      match_note_id: null,
      confidence: 0,
      reasoning: "Error occurred during categorization"
    };
  }
}
