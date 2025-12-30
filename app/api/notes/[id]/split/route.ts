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

    const { message_ids } = await request.json();

    if (!Array.isArray(message_ids) || message_ids.length === 0) {
      return NextResponse.json({ error: "Invalid message_ids" }, { status: 400 });
    }

    // Fetch the messages to split
    const { data: messagesToSplit, error: fetchError } = await supabase
      .from("messages")
      .select("*")
      .in("id", message_ids)
      .eq("note_id", id);

    if (fetchError) throw fetchError;

    if (!messagesToSplit || messagesToSplit.length === 0) {
      return NextResponse.json({ error: "Messages not found" }, { status: 404 });
    }

    // Generate title and summary for new note
    const newTitle = await generateTitle(messagesToSplit as Message[]);
    const newSummary = await generateSummary(messagesToSplit as Message[]);

    // Create new note
    const { data: newNote, error: createError } = await supabase
      .from("notes")
      .insert({
        user_id: user.id,
        title: newTitle,
        summary: newSummary,
      })
      .select()
      .single();

    if (createError) throw createError;

    // Move selected messages to new note
    const { error: moveError } = await supabase
      .from("messages")
      .update({ note_id: newNote.id })
      .in("id", message_ids);

    if (moveError) throw moveError;

    // Generate tags for new note
    const { data: existingTags } = await supabase
      .from("tags")
      .select("name")
      .eq("user_id", user.id);

    const existingTagNames = existingTags?.map((t) => t.name) || [];
    const tagResult = await generateTags(newTitle, messagesToSplit as Message[], existingTagNames);

    for (const tagName of tagResult.tags) {
      const { data: tag } = await supabase
        .from("tags")
        .upsert({ user_id: user.id, name: tagName }, { onConflict: "user_id,name" })
        .select()
        .single();

      if (tag) {
        await supabase.from("note_tags").insert({
          note_id: newNote.id,
          tag_id: tag.id,
        });
      }
    }

    // Check if original note needs summary update
    const { data: remainingMessages } = await supabase
      .from("messages")
      .select("*")
      .eq("note_id", id);

    if (remainingMessages && remainingMessages.length > 0) {
      const updatedTitle = await generateTitle(remainingMessages as Message[]);
      const updatedSummary = await generateSummary(remainingMessages as Message[]);

      await supabase
        .from("notes")
        .update({
          title: updatedTitle,
          summary: updatedSummary,
        })
        .eq("id", id);

      // Regenerate tags for original note
      const updatedTagResult = await generateTags(
        updatedTitle,
        remainingMessages as Message[],
        existingTagNames
      );

      await supabase.from("note_tags").delete().eq("note_id", id);

      for (const tagName of updatedTagResult.tags) {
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
    } else {
      // If no messages left, delete the original note
      await supabase.from("notes").delete().eq("id", id);
    }

    // Fetch complete notes
    const { data: originalNote } = await supabase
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

    const { data: splitNote } = await supabase
      .from("notes")
      .select(`
        *,
        messages (*),
        note_tags (
          tag_id,
          tags (*)
        )
      `)
      .eq("id", newNote.id)
      .single();

    return NextResponse.json({
      original_note: originalNote
        ? {
            ...originalNote,
            tags: originalNote.note_tags?.map((nt: any) => nt.tags).filter(Boolean) || [],
          }
        : null,
      new_note: {
        ...splitNote,
        tags: splitNote.note_tags?.map((nt: any) => nt.tags).filter(Boolean) || [],
      },
    });
  } catch (error: any) {
    console.error("Split note error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
