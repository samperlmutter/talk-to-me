import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateTitle, generateSummary } from "@/lib/gemini/summarize";
import { generateTags } from "@/lib/gemini/generate-tags";
import { Message } from "@/types";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { note_ids } = await request.json();

    if (!Array.isArray(note_ids) || note_ids.length === 0) {
      return NextResponse.json({ error: "Invalid note_ids" }, { status: 400 });
    }

    // Fetch all notes to merge including the target note
    const allNoteIds = [id, ...note_ids];

    const { data: notesToMerge, error: fetchError } = await supabase
      .from("notes")
      .select(`
        *,
        messages (*)
      `)
      .in("id", allNoteIds)
      .eq("user_id", user.id);

    if (fetchError) throw fetchError;

    if (!notesToMerge || notesToMerge.length === 0) {
      return NextResponse.json({ error: "Notes not found" }, { status: 404 });
    }

    // Combine all messages
    const allMessages: Message[] = notesToMerge
      .flatMap((note: any) => note.messages || [])
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    // Generate new title and summary
    const newTitle = await generateTitle(allMessages);
    const newSummary = await generateSummary(allMessages);

    // Update the target note
    const { error: updateError } = await supabase
      .from("notes")
      .update({
        title: newTitle,
        summary: newSummary,
      })
      .eq("id", id);

    if (updateError) throw updateError;

    // Move all messages to the target note
    const messageIds = allMessages.map((m) => m.id);
    const { error: moveError } = await supabase
      .from("messages")
      .update({ note_id: id })
      .in("id", messageIds);

    if (moveError) throw moveError;

    // Delete source notes (not the target)
    if (note_ids.length > 0) {
      const { error: deleteError } = await supabase
        .from("notes")
        .delete()
        .in("id", note_ids);

      if (deleteError) throw deleteError;
    }

    // Regenerate tags
    const { data: existingTags } = await supabase
      .from("tags")
      .select("name")
      .eq("user_id", user.id);

    const existingTagNames = existingTags?.map((t) => t.name) || [];
    const tagResult = await generateTags(newTitle, allMessages, existingTagNames);

    // Remove old tags
    await supabase.from("note_tags").delete().eq("note_id", id);

    // Add new tags
    for (const tagName of tagResult.tags) {
      const { data: tag } = await supabase
        .from("tags")
        .upsert({ user_id: user.id, name: tagName }, { onConflict: "user_id,name" })
        .select()
        .single();

      if (tag) {
        await supabase.from("note_tags").insert({
          note_id: id,
          tag_id: tag.id,
        });
      }
    }

    // Fetch and return the merged note
    const { data: mergedNote } = await supabase
      .from("notes")
      .select(`
        *,
        messages (*),
        note_tags (
          tag_id,
          tags (*)
        )
      `)
      .eq("id", id)
      .single();

    return NextResponse.json({
      note: {
        ...mergedNote,
        tags: mergedNote.note_tags?.map((nt: any) => nt.tags).filter(Boolean) || [],
      },
    });
  } catch (error: any) {
    console.error("Merge notes error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
