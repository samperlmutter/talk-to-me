import { textModel } from "./client";
import { Message, SummaryUpdateCheck } from "@/types";

export async function generateTitle(messages: Message[]): Promise<string> {
  const messagesContent = messages.map((m) => m.content).join("\n\n");

  const prompt = `Generate a concise title (3-7 words) for a note containing these thoughts:

"""
${messagesContent}
"""

The title should capture the main topic or theme.
Respond with only the title, no quotes or explanation.`;

  try {
    const result = await textModel.generateContent(prompt);
    const title = result.response.text().trim();
    return title.replace(/^["']|["']$/g, ""); // Remove quotes if present
  } catch (error) {
    console.error("Error generating title:", error);
    return "Untitled Note";
  }
}

export async function generateSummary(messages: Message[]): Promise<string> {
  const messagesContent = messages.map((m) => m.content).join("\n\n");

  const prompt = `Summarize the following collection of thoughts/messages in 2-3 sentences:

"""
${messagesContent}
"""

Capture the key ideas, decisions, or themes.
Write in a neutral, descriptive tone.
Respond with only the summary.`;

  try {
    const result = await textModel.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    console.error("Error generating summary:", error);
    return messages[0]?.content || "No summary available";
  }
}

export async function checkSummaryUpdate(
  currentSummary: string,
  newMessage: string,
  allMessages: Message[]
): Promise<SummaryUpdateCheck> {
  const allMessagesContent = allMessages.map((m) => m.content).join("\n\n");

  const prompt = `Determine if a note's summary needs to be updated after new content was added.

Current summary:
"""
${currentSummary}
"""

New message added:
"""
${newMessage}
"""

All messages in note:
"""
${allMessagesContent}
"""

Does the new message significantly change the note's scope, topic, or key points?

Respond with JSON:
{
  "needs_update": true | false,
  "reason": "brief explanation"
}`;

  try {
    const result = await textModel.generateContent(prompt);
    const response = result.response.text();

    // Extract JSON from markdown code block if present
    const jsonMatch = response.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) ||
                      response.match(/(\{[\s\S]*\})/);

    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[1]) as SummaryUpdateCheck;
    return parsed;
  } catch (error) {
    console.error("Error checking summary update:", error);
    return {
      needs_update: false,
      reason: "Error occurred during check"
    };
  }
}
