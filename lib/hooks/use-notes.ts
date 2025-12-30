"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { NoteWithDetails } from "@/types";

export function useNotes() {
  const [notes, setNotes] = useState<NoteWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const supabase = createClient();

      const { data: notesData, error: notesError } = await supabase
        .from("notes")
        .select(`
          *,
          messages (*),
          note_tags (
            tag_id,
            tags (*)
          )
        `)
        .order("updated_at", { ascending: false });

      if (notesError) throw notesError;

      const formattedNotes: NoteWithDetails[] = (notesData || []).map((note: any) => ({
        ...note,
        messages: note.messages || [],
        tags: note.note_tags?.map((nt: any) => nt.tags).filter(Boolean) || [],
      }));

      setNotes(formattedNotes);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  return {
    notes,
    loading,
    error,
    refetch: fetchNotes,
  };
}

export function useNote(noteId: string) {
  const [note, setNote] = useState<NoteWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNote = useCallback(async () => {
    try {
      setLoading(true);
      const supabase = createClient();

      const { data: noteData, error: noteError } = await supabase
        .from("notes")
        .select(`
          *,
          messages (*),
          note_tags (
            tag_id,
            tags (*)
          )
        `)
        .eq("id", noteId)
        .single();

      if (noteError) throw noteError;

      const formattedNote: NoteWithDetails = {
        ...noteData,
        messages: (noteData.messages || []).sort((a: any, b: any) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
        tags: noteData.note_tags?.map((nt: any) => nt.tags).filter(Boolean) || [],
      };

      setNote(formattedNote);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [noteId]);

  useEffect(() => {
    fetchNote();
  }, [fetchNote]);

  return {
    note,
    loading,
    error,
    refetch: fetchNote,
  };
}
