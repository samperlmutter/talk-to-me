"use client";

import { use, useState } from "react";
import { useNote } from "@/lib/hooks/use-notes";
import { MessageBubble } from "@/components/message-bubble";
import { ChatInput } from "@/components/chat-input";
import { TagBadge } from "@/components/tag-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, MoreVertical, ArrowLeft, SplitSquareVertical } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatRelativeTime } from "@/lib/utils";

export default function NotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { note, loading, error, refetch } = useNote(id);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [splitMode, setSplitMode] = useState(false);
  const [selectedMessages, setSelectedMessages] = useState<string[]>([]);

  const handleSendMessage = async (content: string) => {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          note_id: id,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      toast.success("Message added");
      refetch();
    } catch (error) {
      toast.error("Failed to send message. Please try again.");
      throw error;
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const response = await fetch(`/api/messages/${messageId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete message");
      }

      toast.success("Message deleted", {
        action: {
          label: "Undo",
          onClick: () => {
            toast.info("Undo not yet implemented");
          },
        },
      });

      refetch();
    } catch (error) {
      toast.error("Failed to delete message");
    }
  };

  const handleDeleteNote = async () => {
    try {
      const response = await fetch(`/api/notes?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete note");
      }

      toast.success("Note deleted");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error("Failed to delete note");
    }
  };

  const handleSplitNote = async () => {
    if (selectedMessages.length === 0) {
      toast.error("Please select at least one message to split");
      return;
    }

    try {
      const response = await fetch(`/api/notes/${id}/split`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message_ids: selectedMessages,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to split note");
      }

      const data = await response.json();
      toast.success("Note split successfully");
      setSplitMode(false);
      setSelectedMessages([]);
      router.push(`/notes/${data.new_note.id}`);
      router.refresh();
    } catch (error) {
      toast.error("Failed to split note");
    }
  };

  const toggleMessageSelection = (messageId: string) => {
    setSelectedMessages((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="text-center text-destructive">
        <p>Error loading note: {error || "Note not found"}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to notes
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setSplitMode(!splitMode)}>
                <SplitSquareVertical className="h-4 w-4 mr-2" />
                {splitMode ? "Cancel split" : "Split note"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeleteDialogOpen(true)}
                className="text-destructive"
              >
                Delete note
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <h1 className="text-3xl font-bold mb-2">{note.title}</h1>
        {note.summary && (
          <p className="text-muted-foreground mb-4">{note.summary}</p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {note.tags?.map((tag) => (
            <TagBadge key={tag.id} tag={tag} />
          ))}
          <span className="text-xs text-muted-foreground">
            Updated {formatRelativeTime(note.updated_at)}
          </span>
        </div>
      </div>

      {splitMode && (
        <div className="mb-4 p-4 border rounded-lg bg-accent">
          <div className="flex items-center justify-between">
            <p className="text-sm">
              Select messages to split into a new note ({selectedMessages.length} selected)
            </p>
            <Button onClick={handleSplitNote} size="sm" disabled={selectedMessages.length === 0}>
              Split selected
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-4 mb-6">
        {note.messages?.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onDelete={!splitMode ? handleDeleteMessage : undefined}
            selectable={splitMode}
            selected={selectedMessages.includes(message.id)}
            onSelect={toggleMessageSelection}
          />
        ))}
      </div>

      {!splitMode && (
        <div className="sticky bottom-0 bg-background pt-4 pb-6 border-t">
          <ChatInput onSend={handleSendMessage} />
        </div>
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this note and all {note.messages?.length || 0} messages.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteNote} className="bg-destructive">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
