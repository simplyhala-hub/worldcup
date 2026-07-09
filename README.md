# World Cup Predictions App

A ready-to-deploy office World Cup prediction league.

## What it does
- Users join with name only.
- Predictions lock automatically at kickoff.
- 1 correct winner prediction = 1 point.
- Live leaderboard.
- Downloadable 1080x1350 daily leaderboard image.
- QR code for sharing.
- Simple admin panel to enter match winners.

## Deploy steps

### 1) Create Supabase project
1. Go to Supabase and create a free project.
2. Open SQL Editor.
3. Paste everything from `supabase/schema.sql` and run it.
4. Copy your Project URL and anon public key.

### 2) Deploy to Vercel
1. Upload/import this project into Vercel.
2. Add these environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ADMIN_PIN`
   - `NEXT_PUBLIC_APP_URL`
3. Click Deploy.

### 3) Share
Send the Vercel URL to colleagues by WhatsApp or Teams. They only need to enter their name once.

## Admin
Scroll to Admin section and enter your PIN. You can set winners after each match. Points update automatically.

## Important note
The seeded matches are placeholders for the current knockout stage. Update teams/kickoff times in Supabase if fixtures change.
