# Ndakumva

Anonymous peer support circles. Members join with a card code, borrow a face, and tell a story that a helper rewrites without names or places. The circle never learns who wrote it.

**This is a test version. Use invented stories only.** See "Before real members" below.

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000. With no settings, the app uses a throwaway database in memory. Restarting clears it.

| Code | Who |
| --- | --- |
| DEMA 2345, DEMB 2345, DEMC 2345, DEMD 2345 | Members |
| HELP 2345 | Helper |
| CARE 2345 | Clinician |

Use a separate private window for each person. A room needs four people before a story can be told.

## Use Supabase

1. Run `supabase/migrations/0001_init.sql` on the project.
2. Copy `.env.example` to `.env.local` and fill it in. Make `CARD_PEPPER` with `openssl rand -hex 32`.
3. Run `CARD_PEPPER=... npm run cards -- 20 member` (also `helper`, `clinician`). Run the SQL it prints, then delete the output.

The browser never talks to Supabase. Tables sit in a private schema, and the server calls checked functions with the publishable key.

## What is kept

- Card codes: only a scrambled form.
- Recordings: already disguised when recorded, deleted when the member says yes, or after seven days.
- Stories: deleted once told. Clinician messages: deleted after seven days.
- The app stores no names, phone numbers or internet addresses. The hosting company may still log addresses.

Old data is cleared when someone opens a door or the desk, not on a timer.

## Before real members

- A licensed psychologist approves the safety plan and writes the safety questions. They are not in the app yet.
- Hosting in Rwanda, or written approval to host abroad.
- Call 8015 and 112 and confirm both.
- Test the voice disguise with people who know the speaker. It only changes pitch, so it is weak.
- An outside security test.
