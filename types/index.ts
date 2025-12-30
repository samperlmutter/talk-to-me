export interface Note {
  id: string;
  user_id: string;
  title: string;
  summary: string | null;
  created_at: string;
  updated_at: string;
  tags?: Tag[];
  messages?: Message[];
}

export interface Message {
  id: string;
  note_id: string;
  user_id: string;
  content: string;
  embedding?: number[];
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

export interface NoteTag {
  note_id: string;
  tag_id: string;
}

export interface NoteWithDetails extends Note {
  tags: Tag[];
  messages: Message[];
}

export interface SearchResult {
  message: Message;
  note: Note;
  similarity: number;
}

export interface Citation {
  note_id: string;
  note_title: string;
  message_id: string;
  snippet: string;
}

export interface ChatResponse {
  message: Message;
  note: Note;
  is_new_note: boolean;
}

export interface CategorizationResult {
  match_note_id: string | null;
  confidence: number;
  reasoning: string;
}

export interface TagGenerationResult {
  tags: string[];
  new_tags: string[];
}

export interface SummaryUpdateCheck {
  needs_update: boolean;
  reason: string;
}
