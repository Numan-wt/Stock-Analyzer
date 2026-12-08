# Stock-Analyzer
AI-powered stock analysis dashboard that converts YouTube analyst videos into actionable market insights using transcription, translation, sentiment analysis, price chart visualization, and signal validation

## MP4 / MP3 transcription

For word-timed transcription, configure a Groq API key. The server prefers Groq
Whisper Large V3 when `GROQ_API_KEY` is present; it requests both segment and
word timestamps. Groq's free plan has usage limits. For local development, use
Node.js 20.6 or newer, create a `.env` file in the project root, and add:

```env
GROQ_API_KEY=your_groq_api_key
```

`OPENAI_API_KEY` remains an optional fallback for transcription and is used for
AI signal extraction when configured. The `.env` file is ignored by Git. Start
the app with `npm run dev` or `npm run server`; both commands load it
automatically. Never put API keys in frontend code or commit them.

For Vercel, add `GROQ_API_KEY` under **Project Settings → Environment
Variables**, enable it for the environments you use, then redeploy. YouTube
word-level highlighting requires the server to obtain and transcribe the video's
audio; if only caption text is available, the app can only highlight caption
segments.
