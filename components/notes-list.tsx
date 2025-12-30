"use client";

import { NoteWithDetails } from "@/types";
import { NoteCard } from "./note-card";
import { EmptyState } from "./empty-state";

interface NotesListProps {
  notes: NoteWithDetails[];
}

export function NotesList({ notes }: NotesListProps) {
  if (notes.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {notes.map((note) => (
        <NoteCard key={note.id} note={note} />
      ))}
    </div>
  );
}
