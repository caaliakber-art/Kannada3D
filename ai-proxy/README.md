# AI proxy (Vercel)

Holds the Gemini key so the app never sees it. Endpoint: `POST /api/ai` with `{"op": "..."}`.

- Key: Vercel project > Settings > Environment Variables > `GEMINI_API_KEY` (Sensitive). Never commit it.
- Only `https://caaliakber-art.github.io` may call it (`ALLOWED_ORIGINS` to change).
- Only the operations in `OPS` in `api/ai.js` are allowed.
- Optional env: `GEMINI_MODEL` (default `gemini-flash-latest`), `LIMIT_PER_MINUTE` (12), `LIMIT_PER_DAY` (300).
- `TEACHER_NOTES` (optional, private): one line of persona details for Ask Teacher, e.g. teacher names, school, classmates. Kept in Vercel only because this repo is public.
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (optional): phone alerts for the teacher's inbox. Make them on the site's keys.html page (made in the browser, never sent anywhere), then redeploy.
