import { MessageCircle } from "lucide-react";

export function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <MessageCircle className="h-16 w-16 text-muted-foreground mb-4" />
      <h2 className="text-2xl font-semibold mb-2">No notes yet</h2>
      <p className="text-muted-foreground mb-6">
        Start chatting to capture your thoughts!
      </p>
      <p className="text-sm text-muted-foreground">
        Click the + button to add your first note
      </p>
    </div>
  );
}
