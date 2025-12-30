import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/gemini/embeddings";
import { categorizeMessage } from "@/lib/gemini/categorize";
import { generateTitle, generateSummary, checkSummaryUpdate } from "@/lib/gemini/summarize";
import { generateTags } from "@/lib/gemini/generate-tags";
import { ChatResponse, Note, Message } from "@/types";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { content, note_id, force_new_note } = await request.json();

    if (!content || typeof content !== "string") {
      return NextResponse.json({ error: "Invalid content" }, { status: 400 });
    }

    // Generate embedding for the message
    const embedding = await generateEmbedding(content);

    let targetNoteId = note_id;
    let isNewNote = false;

    // If note_id is provided, skip categorization
    if (!note_id && !force_new_note) {
      // Fetch recent notes with messages for categorization
      const { data: recentNotes } = await supabase
        .from("notes")
        .select(`
          *,
          messages (*)
        `)
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(10);

      if (recentNotes && recentNotes.length > 0) {
        // Categorize the message
        const categorization = await categorizeMessage(content, recentNotes as any);

        if (categorization.match_note_id && categorization.confidence > 0.7) {
          targetNoteId = categorization.match_note_id;
        }
      }
    }

    // Create new note if no match found
    if (!targetNoteId) {
      isNewNote = true;

      // Generate title from message
      const title = await generateTitle([{ content } as Message]);

      // Create the note
      const { data: newNote, error: noteError } = await supabase
        .from("notes")
        .insert({
          user_id: user.id,
          title,
          summary: content,
        })
        .select()
        .single();

      if (noteError) throw noteError;

      targetNoteId = newNote.id;

      // Generate and save tags
      const { data: existingTags } = await supabase
        .from("tags")
        .select("name")
        .eq("user_id", user.id);

      const existingTagNames = existingTags?.map((t) => t.name) || [];
      const tagResult = await generateTags(title, [{ content } as Message], existingTagNames);

      // Create new tags and associate with note
      for (const tagName of tagResult.tags) {
        const { data: tag } = await supabase
          .from("tags")
          .upsert({ user_id: user.id, name: tagName }, { onConflict: "user_id,name" })
          .select()
          .single();

        if (tag) {
          await supabase.from("note_tags").insert({
            note_id: targetNoteId,
            tag_id: tag.id,
          });
        }
      }
    } else {
      // Existing note - check if we need to update summary/tags
      const { data: existingNote } = await supabase
        .from("notes")
        .select(`
          *,
          messages (*)
        `)
        .eq("id", targetNoteId)
        .single();

      if (existingNote && existingNote.summary) {
        const allMessages = [...(existingNote.messages || []), { content } as Message];
        const updateCheck = await checkSummaryUpdate(
          existingNote.summary,
          content,
          allMessages
        );

        if (updateCheck.needs_update) {
          const newSummary = await generateSummary(allMessages);
          const newTitle = await generateTitle(allMessages);

          await supabase
            .from("notes")
            .update({ summary: newSummary, title: newTitle })
            .eq("id", targetNoteId);

          // Regenerate tags
          const { data: existingTags } = await supabase
            .from("tags")
            .select("name")
            .eq("user_id", user.id);

          const existingTagNames = existingTags?.map((t) => t.name) || [];
          const tagResult = await generateTags(newTitle, allMessages, existingTagNames);

          // Remove old tags
          await supabase.from("note_tags").delete().eq("note_id", targetNoteId);

          // Add new tags
          for (const tagName of tagResult.tags) {
            const { data: tag } = await supabase
              .from("tags")
              .upsert({ user_id: user.id, name: tagName }, { onConflict: "user_id,name" })
              .select()
              .single();

            if (tag) {
              await supabase.from("note_tags").insert({
                note_id: targetNoteId,
                tag_id: tag.id,
              });
            }
          }
        }
      }
    }

    // Create the message
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .insert({
        note_id: targetNoteId,
        user_id: user.id,
        content,
        embedding,
      })
      .select()
      .single();

    if (messageError) throw messageError;

    // Fetch the complete note with tags
    const { data: finalNote } = await supabase
      .from("notes")
      .select(`
        *,
        note_tags (
          tag_id,
          tags (*)
        )
      `)
      .eq("id", targetNoteId)
      .single();

    const response: ChatResponse = {
      message,
      note: {
        ...finalNote,
        tags: finalNote.note_tags?.map((nt: any) => nt.tags).filter(Boolean) || [],
      } as Note,
      is_new_note: isNewNote,
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Internal server error", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}
