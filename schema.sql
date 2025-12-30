-- Enable pgvector extension
create extension if not exists vector;

-- Notes table
create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  summary text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Messages table
create table messages (
  id uuid primary key default gen_random_uuid(),
  note_id uuid references notes(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  embedding vector(768),
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Tags table
create table tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  created_at timestamptz default now() not null,
  unique(user_id, name)
);

-- Note-Tag junction table
create table note_tags (
  note_id uuid references notes(id) on delete cascade not null,
  tag_id uuid references tags(id) on delete cascade not null,
  primary key (note_id, tag_id)
);

-- Indexes
create index messages_note_id_idx on messages(note_id);
create index messages_user_id_idx on messages(user_id);
create index notes_user_id_idx on notes(user_id);
create index notes_updated_at_idx on notes(updated_at desc);
create index tags_user_id_idx on tags(user_id);

-- Vector similarity search index
create index messages_embedding_idx on messages
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

-- Updated_at trigger function
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Apply trigger to notes
create trigger notes_updated_at
  before update on notes
  for each row execute function update_updated_at();

-- Apply trigger to messages
create trigger messages_updated_at
  before update on messages
  for each row execute function update_updated_at();

-- Function to update note's updated_at when messages change
create or replace function update_note_timestamp()
returns trigger as $$
begin
  if TG_OP = 'DELETE' then
    update notes set updated_at = now() where id = old.note_id;
    return old;
  else
    update notes set updated_at = now() where id = new.note_id;
    return new;
  end if;
end;
$$ language plpgsql;

create trigger messages_update_note_timestamp
  after insert or update or delete on messages
  for each row execute function update_note_timestamp();

-- Row Level Security
alter table notes enable row level security;
alter table messages enable row level security;
alter table tags enable row level security;
alter table note_tags enable row level security;

-- RLS Policies
create policy "Users can manage own notes"
  on notes for all using (auth.uid() = user_id);

create policy "Users can manage own messages"
  on messages for all using (auth.uid() = user_id);

create policy "Users can manage own tags"
  on tags for all using (auth.uid() = user_id);

create policy "Users can manage own note_tags"
  on note_tags for all using (
    note_id in (select id from notes where user_id = auth.uid())
  );
