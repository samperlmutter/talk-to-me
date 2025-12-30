"use client";

import { Message } from "@/types";
import { formatRelativeTime } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Trash2, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui/button";

interface MessageBubbleProps {
  message: Message;
  onDelete?: (messageId: string) => void;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (messageId: string) => void;
}

export function MessageBubble({
  message,
  onDelete,
  selectable,
  selected,
  onSelect,
}: MessageBubbleProps) {
  const [showActions, setShowActions] = useState(false);

  return (
    <div
      className="group relative"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex items-start gap-3">
        {selectable && (
          <div
            onClick={() => onSelect?.(message.id)}
            className="flex-shrink-0 mt-1 cursor-pointer"
          >
            <div
              className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                selected
                  ? "bg-primary border-primary"
                  : "border-muted-foreground/30 hover:border-primary"
              }`}
            >
              {selected && <Check className="h-3 w-3 text-primary-foreground" />}
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="bg-card border rounded-lg p-4">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              className="markdown prose-invert max-w-none"
            >
              {message.content}
            </ReactMarkdown>
          </div>
          <div className="flex items-center justify-between mt-1 px-1">
            <span className="text-xs text-muted-foreground">
              {formatRelativeTime(message.created_at)}
            </span>
            {showActions && onDelete && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(message.id)}
                className="h-6 px-2 text-xs text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
