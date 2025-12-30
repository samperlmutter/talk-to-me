import { textModel } from "./client";
import { Message, TagGenerationResult } from "@/types";

export async function generateTags(
  title: string,
  messages: Message[],
  existingUserTags: string[]
): Promise<TagGenerationResult> {
  const messagesContent = messages.map((m) => m.content).join("\n\n");

  const prompt = `Generate relevant tags for categorizing this note.

Note title: ${title}
Content:
"""
${messagesContent}
"""

Existing user tags: ${existingUserTags.length > 0 ? existingUserTags.join(", ") : "none"}

Rules:
- Return 1-5 tags
- Prefer existing tags if relevant
- Tags should be lowercase, single words or hyphenated phrases
- Focus on topic, project, or theme

Respond with JSON:
{
  "tags": ["tag1", "tag2"],
  "new_tags": ["any-new-tag"]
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

    const parsed = JSON.parse(jsonMatch[1]) as TagGenerationResult;
    return parsed;
  } catch (error) {
    console.error("Error generating tags:", error);
    return {
      tags: [],
      new_tags: []
    };
  }
}
