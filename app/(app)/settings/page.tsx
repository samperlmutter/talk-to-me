"use client";

import { useTags } from "@/lib/hooks/use-tags";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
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
import { useState } from "react";

export default function SettingsPage() {
  const { tags, loading, error, refetch } = useTags();
  const [deleteTagId, setDeleteTagId] = useState<string | null>(null);

  const handleDeleteTag = async (tagId: string) => {
    try {
      const response = await fetch(`/api/tags?id=${tagId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete tag");
      }

      toast.success("Tag deleted");
      refetch();
    } catch (error) {
      toast.error("Failed to delete tag");
    } finally {
      setDeleteTagId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link href="/">
          <Button variant="ghost" size="sm" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to notes
          </Button>
        </Link>

        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Manage your tags and preferences
        </p>
      </div>

      <div className="border rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Tags</h2>

        {error && (
          <p className="text-destructive mb-4">Error loading tags: {error}</p>
        )}

        {!error && tags.length === 0 && (
          <p className="text-muted-foreground">
            No tags yet. Tags will be automatically generated as you create notes.
          </p>
        )}

        {!error && tags.length > 0 && (
          <div className="space-y-2">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <span className="font-medium">{tag.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTagId(tag.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog
        open={deleteTagId !== null}
        onOpenChange={() => setDeleteTagId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this tag?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the tag from all notes. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTagId && handleDeleteTag(deleteTagId)}
              className="bg-destructive"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
