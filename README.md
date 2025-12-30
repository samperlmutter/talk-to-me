# Talk to Me - AI Notes App

A chat-based notes app where you fire off thoughts like text messages. AI automatically organizes messages into notes, generates summaries/titles/tags, and enables semantic search and Q&A over all captured thoughts.

Inspired by Slack's "message yourself" feature - casual, fast thought capture with intelligent organization.

## Features

- **Chat-Based Input**: Capture thoughts quickly like sending text messages
- **AI Categorization**: Automatically groups related messages into notes
- **Smart Summaries**: AI generates titles and summaries for each note
- **Auto-Tagging**: Intelligent tag generation for easy organization
- **Semantic Search**: Find notes by meaning, not just keywords
- **AI Q&A**: Ask questions about your notes and get intelligent answers
- **Note Management**: Merge, split, and organize notes easily
- **Dark Mode**: Beautiful dark theme optimized for focus
- **Mobile-First**: Responsive design that works great on any device
- **Self-Hostable**: Deploy to Vercel or run with Docker

## Tech Stack

- **Framework**: Next.js 15+ (App Router)
- **Database**: Supabase (PostgreSQL + pgvector)
- **Auth**: Supabase Auth
- **AI**: Google Gemini (gemini-1.5-flash, text-embedding-004)
- **Styling**: Tailwind CSS + shadcn/ui
- **Deployment**: Vercel or Docker

## Prerequisites

Before you begin, you'll need:

1. **Supabase Account** - [Sign up here](https://supabase.com)
2. **Google AI API Key** - [Get one here](https://makersuite.google.com/app/apikey)
3. **Node.js 20+** - For local development
4. **Docker** (optional) - For containerized deployment

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd talk-to-me
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

#### Create a Supabase Project

1. Go to [Supabase](https://supabase.com) and create a new project
2. Wait for the project to finish setting up

#### Run the Database Schema

1. In your Supabase project, go to the SQL Editor
2. Copy the contents of `schema.sql` from this repository
3. Paste it into the SQL Editor and run it
4. This will create all necessary tables, indexes, and security policies

#### Get Your Supabase Credentials

1. Go to Project Settings > API
2. Copy your `Project URL` (NEXT_PUBLIC_SUPABASE_URL)
3. Copy your `anon/public` key (NEXT_PUBLIC_SUPABASE_ANON_KEY)
4. Copy your `service_role` key (SUPABASE_SERVICE_ROLE_KEY)

### 4. Set Up Google Gemini

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the API key (GEMINI_API_KEY)

### 5. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and add your credentials:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Gemini
GEMINI_API_KEY=your_gemini_api_key_here

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 7. Create Your First Account

1. Navigate to `/signup`
2. Create an account with email and password
3. You'll be automatically logged in and redirected to the home page

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Go to [Vercel](https://vercel.com) and import your repository
3. Add the environment variables from `.env`
4. Deploy!

Vercel will automatically detect Next.js and configure everything correctly.

### Deploy with Docker

Build and run with Docker Compose:

```bash
# Create a .env file with your credentials
cp .env.example .env
# Edit .env with your actual credentials

# Build and run
docker-compose up -d
```

The app will be available at [http://localhost:3000](http://localhost:3000).

To stop:

```bash
docker-compose down
```

## Usage Guide

### Capturing Thoughts

**Mobile:**
- Tap the floating + button at the bottom right
- Type your thought and send
- Toggle "Force new note" to always create a new note instead of categorizing

**Desktop:**
- Click "New Chat" button at the bottom right
- Same options as mobile

### Viewing Notes

- All notes are displayed on the home page
- Sorted by most recently updated
- Shows title, summary, tags, and message count
- Click any note to view details

### Chatting in a Note

- Open a note
- Scroll to the bottom
- Type in the chat input
- Messages are added to the note with AI updating the summary/tags as needed

### Search

**Semantic Search:**
1. Click the search icon or go to `/search`
2. Type your query
3. View matching messages sorted by relevance

**AI Q&A:**
1. Go to search page
2. Switch to "Ask AI" tab
3. Type your question
4. Get an AI-generated answer with source citations

### Managing Notes

**Split a Note:**
1. Open the note
2. Click overflow menu (•••) > "Split note"
3. Select messages to move to a new note
4. Click "Split selected"

**Merge Notes:**
- Currently implemented in the API (`/api/notes/[id]/merge`)
- UI can be added in future updates

**Delete a Note:**
1. Open the note
2. Click overflow menu (•••) > "Delete note"
3. Confirm deletion

### Managing Tags

1. Click overflow menu in header > "Tag Management"
2. View all your tags
3. Delete tags if needed (removes from all notes)

## Architecture

### Data Flow

1. **Message Creation**:
   - User sends message → Generate embedding
   - If global: Search for similar messages → Categorize with AI
   - If match found: Add to existing note, check if summary needs update
   - If no match: Create new note, generate title/summary/tags

2. **Search**:
   - User enters query → Generate embedding
   - Vector similarity search across all messages
   - Return top matches with note context

3. **Q&A**:
   - User asks question → Generate embedding
   - Find relevant messages via vector search
   - Send to Gemini with context → Stream answer with citations

### Key Files

```
talk-to-me/
├── app/
│   ├── (auth)/          # Login/signup pages
│   ├── (app)/           # Main app pages (notes, search, settings)
│   └── api/             # API routes (chat, search, ask, notes, tags)
├── components/          # React components
├── lib/
│   ├── gemini/          # AI services (categorize, summarize, tags, Q&A)
│   ├── supabase/        # Database client setup
│   ├── hooks/           # Custom React hooks
│   └── utils.ts         # Utility functions
├── types/               # TypeScript type definitions
└── schema.sql           # Database schema
```

## Troubleshooting

### Database Issues

- Ensure pgvector extension is enabled
- Check that all tables and indexes were created successfully
- Verify RLS policies are active

### AI Issues

- Verify your Gemini API key is correct
- Check API quota limits
- Ensure proper API key permissions

### Build Errors

- Clear `.next` folder: `rm -rf .next`
- Clear node_modules: `rm -rf node_modules && npm install`
- Check Node.js version: `node -v` (should be 20+)

### Vector Search Not Working

- Ensure messages have embeddings (check database)
- Verify pgvector extension is installed
- Check vector index was created properly

## Future Enhancements

Potential features for future development:

- [ ] Real-time collaboration
- [ ] Voice input for messages
- [ ] Export notes to Markdown/PDF
- [ ] Integration with calendar/tasks
- [ ] Custom AI prompts/models
- [ ] Bulk note operations UI
- [ ] Advanced search filters
- [ ] Note templates
- [ ] Sharing and collaboration

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues or questions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the troubleshooting section above

---

Built with Next.js, Supabase, and Google Gemini
