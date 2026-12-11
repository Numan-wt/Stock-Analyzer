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
accurate word-level highlighting requires the server to obtain and transcribe
the video's audio. If only caption timestamps are available, the app still
highlights individual words by estimating their timing within each caption;
these highlights may not match the spoken word exactly.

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

## Deploy to Google Cloud Run

The app serves its built frontend and API from one Node.js service. From the
repository root, install and initialize the
[Google Cloud CLI](https://cloud.google.com/sdk/docs/install), select a Google
Cloud project with billing enabled, and initialize the CLI:

```powershell
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
```

Then deploy from the repository root:

```powershell
gcloud run deploy stocklens --source . --region asia-south1 --allow-unauthenticated
```

Choose a different Cloud Run region if needed. The first deployment may prompt
to enable required APIs. Cloud Run builds the included Dockerfile, which builds
the frontend and installs `ffmpeg` for larger video uploads.

To enable transcription, add `GROQ_API_KEY` (recommended) or `OPENAI_API_KEY`
as a secret in Secret Manager, then attach it to the Cloud Run service as an
environment variable (`GROQ_API_KEY` or `OPENAI_API_KEY`) and deploy a new
revision. `SUPADATA_API_KEY` is optional and can improve YouTube transcript
availability from cloud IP addresses.

The browser-to-server video upload feature uses Vercel Blob. To enable it on
Cloud Run, create/configure a Vercel Blob store, then add its
`BLOB_READ_WRITE_TOKEN` to Cloud Run as a Secret Manager-backed environment
variable. Without that token, the website and YouTube analysis still run, but
direct MP4/MP3 uploads won't work. Keep all API and Blob credentials in Secret
Manager; do not put them in frontend variables or source control.
