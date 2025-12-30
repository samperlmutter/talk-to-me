"use client";

import { useNotes } from "@/lib/hooks/use-notes";
import { NotesList } from "@/components/notes-list";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const { notes, loading, error } = useNotes();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-destructive">
        <p>Error loading notes: {error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Your Notes</h1>
        <p className="text-muted-foreground">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </p>
      </div>
      <NotesList notes={notes} />
    </div>
  );
}
