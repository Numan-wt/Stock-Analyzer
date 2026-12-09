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

Vercel Functions limit incoming request bodies to 4.5 MB. This app therefore
uploads MP4/MP3 files directly from the browser to Vercel Blob and sends only the
Blob path to the analysis function. Create a **private Blob store** in the
project's **Storage** settings, connect it to the project, and add its
`BLOB_READ_WRITE_TOKEN` environment variable so the upload-token endpoint can
authorize browser uploads. The connected store also supplies the server-side
credentials needed to read and delete uploads. Enable the store for the
environments you deploy to, then redeploy. Blob staging accepts files up to
100 MB and automatically expires unfinished uploads after one day. Without
`ffmpeg` on the server, MP4 analysis is limited to 24 MB: larger videos need
audio transcoding before Whisper can process them.
