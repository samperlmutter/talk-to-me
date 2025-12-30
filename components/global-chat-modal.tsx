"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
import { ChatInput } from "./chat-input";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export function GlobalChatModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [forceNewNote, setForceNewNote] = useState(false);

  const handleSend = async (content: string) => {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          force_new_note: forceNewNote,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      const data = await response.json();

      toast.success(
        data.is_new_note ? "New note created!" : "Added to existing note"
      );

      setOpen(false);
      setForceNewNote(false);

      router.push(`/notes/${data.note.id}`);
      router.refresh();
    } catch (error) {
      toast.error("Failed to send message. Please try again.");
      throw error;
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            size="icon"
            className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg md:hidden"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>New Thought</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <ChatInput
              onSend={handleSend}
              placeholder="What's on your mind?"
            />

            <div className="flex items-center space-x-2">
              <Checkbox
                id="force-new"
                checked={forceNewNote}
                onCheckedChange={(checked) => setForceNewNote(checked === true)}
              />
              <Label
                htmlFor="force-new"
                className="text-sm font-normal cursor-pointer"
              >
                Force new note
              </Label>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 hidden md:flex"
      >
        <Plus className="h-5 w-5 mr-2" />
        New Chat
      </Button>
    </>
  );
}
