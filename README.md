# Smart CNC Capture

Operators photograph CNC machine displays; Google Gemini reads the values and the app tracks production.
Next.js on Vercel, with Supabase for the database and photo storage.

## Setup

1. Create a [Supabase](https://supabase.com) project and run `supabase/setup.sql` in its SQL Editor.
   This creates the tables, the private photo bucket and some sample machines, employees and locations.
2. Set these variables in Vercel, or in `.env.local` for local use (see `.env.example`):
   - `GEMINI_API_KEY`: from https://aistudio.google.com/apikey
   - `SUPABASE_URL`: the project URL
   - `SUPABASE_SECRET_KEY`: Supabase > Settings > API Keys > Secret keys. Server only, never expose it.
3. Run `npm install`, then `npm run dev`.

Photos are deleted after 14 days to stay within Supabase's free storage; the readings are kept.
