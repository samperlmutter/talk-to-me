"use client";

import { NoteWithDetails } from "@/types";
import { formatRelativeTime } from "@/lib/utils";
import { TagBadge } from "./tag-badge";
import { MessageCircle } from "lucide-react";
import Link from "next/link";

interface NoteCardProps {
  note: NoteWithDetails;
}

export function NoteCard({ note }: NoteCardProps) {
  return (
    <Link href={`/notes/${note.id}`}>
      <div className="block p-4 border rounded-lg hover:bg-accent transition-colors cursor-pointer">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-lg line-clamp-1">{note.title}</h3>
          <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
            {formatRelativeTime(note.updated_at)}
          </span>
        </div>

        {note.summary && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
            {note.summary}
          </p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1">
            {note.tags?.slice(0, 3).map((tag) => (
              <TagBadge key={tag.id} tag={tag} />
            ))}
            {note.tags && note.tags.length > 3 && (
              <span className="text-xs text-muted-foreground px-2 py-1">
                +{note.tags.length - 3}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MessageCircle className="h-3 w-3" />
            <span>{note.messages?.length || 0}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
