"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Search, Loader2 } from "lucide-react";
import { SearchResult, Citation } from "@/types";
import Link from "next/link";
import { formatRelativeTime } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [aiAnswer, setAiAnswer] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [activeTab, setActiveTab] = useState("messages");

  const handleSearch = async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) throw new Error("Search failed");

      const data = await response.json();
      setSearchResults(data.results);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) throw new Error("Ask AI failed");

      const data = await response.json();
      setAiAnswer(data.answer);
      setCitations(data.citations);
    } catch (error) {
      console.error("Ask AI error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === "messages" && searchResults.length === 0 && query.trim()) {
      handleSearch();
    } else if (value === "ask" && !aiAnswer && query.trim()) {
      handleAskAI();
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-4">Search</h1>

        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                activeTab === "messages" ? handleSearch() : handleAskAI();
              }
            }}
            placeholder="Search your notes..."
            className="flex-1"
          />
          <Button
            onClick={activeTab === "messages" ? handleSearch : handleAskAI}
            disabled={!query.trim() || loading}
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Search className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="messages">Messages</TabsTrigger>
          <TabsTrigger value="ask">Ask AI</TabsTrigger>
        </TabsList>

        <TabsContent value="messages" className="mt-6">
          {searchResults.length === 0 && !loading && (
            <p className="text-center text-muted-foreground py-12">
              No results yet. Try searching for something!
            </p>
          )}

          {loading && (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          <div className="space-y-4">
            {searchResults.map((result) => (
              <Link
                key={result.message.id}
                href={`/notes/${result.note.id}`}
                className="block p-4 border rounded-lg hover:bg-accent transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{result.note.title}</h3>
                  <span className="text-xs text-muted-foreground">
                    {(result.similarity * 100).toFixed(0)}% match
                  </span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {result.message.content}
                </p>
                <span className="text-xs text-muted-foreground mt-2 block">
                  {formatRelativeTime(result.message.created_at)}
                </span>
              </Link>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="ask" className="mt-6">
          {!aiAnswer && !loading && (
            <p className="text-center text-muted-foreground py-12">
              Ask a question about your notes!
            </p>
          )}

          {loading && (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {aiAnswer && !loading && (
            <div>
              <div className="prose prose-invert max-w-none mb-6 p-6 border rounded-lg bg-card">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {aiAnswer}
                </ReactMarkdown>
              </div>

              {citations.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Sources:</h3>
                  <div className="space-y-2">
                    {citations.map((citation) => (
                      <Link
                        key={citation.note_id}
                        href={`/notes/${citation.note_id}`}
                        className="block p-3 border rounded-lg hover:bg-accent transition-colors text-sm"
                      >
                        <div className="font-medium mb-1">{citation.note_title}</div>
                        <div className="text-muted-foreground line-clamp-2">
                          {citation.snippet}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
