import { textModel } from "./client";
import { Note, Message, Citation } from "@/types";

export async function answerQuestion(
  query: string,
  relevantContext: Array<{ note: Note; message: Message }>
): Promise<{ answer: string; citations: Citation[] }> {
  const contextWithIds = relevantContext
    .map(({ note, message }) => {
      return `[Note ID: ${note.id}, Title: ${note.title}, Message ID: ${message.id}]\n${message.content}`;
    })
    .join("\n\n");

  const prompt = `Answer the user's question based on their notes.

Question: ${query}

Relevant notes and messages:
${contextWithIds}

Rules:
- Only use information from the provided context
- Cite sources using [Note: {title}] format
- If the answer isn't in the notes, say so
- Be concise and direct

Answer:`;

  try {
    const result = await textModel.generateContent(prompt);
    const answer = result.response.text().trim();

    // Extract citations from the answer
    const citations: Citation[] = [];
    const seenNotes = new Set<string>();

    relevantContext.forEach(({ note, message }) => {
      if (!seenNotes.has(note.id)) {
        citations.push({
          note_id: note.id,
          note_title: note.title,
          message_id: message.id,
          snippet: message.content.slice(0, 100) + (message.content.length > 100 ? "..." : "")
        });
        seenNotes.add(note.id);
      }
    });

    return {
      answer,
      citations: citations.slice(0, 5) // Limit to top 5 citations
    };
  } catch (error) {
    console.error("Error answering question:", error);
    throw new Error("Failed to generate answer");
  }
}
