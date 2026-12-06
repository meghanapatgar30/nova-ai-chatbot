# NOVA AI – Your Intelligent Assistant

A full-stack, general-purpose AI chatbot powered by the Google Gemini API (`@google/genai`), featuring real-time streaming responses, persistent multi-conversation history, rich Markdown rendering with syntax-highlighted code blocks, and dark/light themes.

> **Environment Note (Live Preview vs. Next.js Export):**  
> Google AI Studio Build's live preview environment runs a Vite + React + Express (`server.ts`) full-stack server on port 3000. Because your assignment specifies **Next.js (App Router) + JavaScript + Tailwind CSS**, this repository provides:
> 1. **Live AI Studio Preview** (root directory): Express (`server.ts`) + React + Tailwind CSS v4 + `@google/genai` running live in AI Studio.
> 2. **Exportable Next.js App Router Project** (`/nextjs-app`): Complete standalone Next.js 15 App Router project in JavaScript (`.js`/`.jsx`) with `app/layout.js`, `app/page.js`, `app/api/chat/route.js`, `components/`, and Tailwind CSS v4 ready to push to GitHub or run locally with `npm run dev`.

---

## Features

- **Real Google Gemini Integration**: Powered by the official `@google/genai` SDK (`gemini-4-hydrogen`) via a secure server-side streaming endpoint (`/api/chat`).
- **Context-Aware Conversations**: Sends full conversation history to Gemini with a dedicated NOVA AI system instruction.
- **Multi-Conversation History (`localStorage`)**: Create new chats, switch between previous conversations, delete individual chats, or clear all history—preserved across page reloads.
- **Rich Markdown & Code Blocks**: Renders headings, bold/italic text, lists, tables, inline code, and syntax-highlighted code blocks (`react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js`) with a one-click **Copy code** button.
- **Response Actions**: Copy entire AI responses, **Regenerate** answers, and **Retry** failed requests on network or API errors.
- **Responsive Design & Theme Toggle**: Collapsible desktop sidebar, mobile slide-over drawer, auto-resizing multiline input (`Enter` to send, `Shift + Enter` for a new line), loading indicators, empty input validation, auto-scroll, and **Dark / Light** theme switching.

---

## Technologies Used

- **Next.js (App Router)** — `/nextjs-app` exportable project (`app/api/chat/route.js`, `app/layout.js`, `app/page.js`)
- **React 19** — Modular functional components and hooks
- **Tailwind CSS v4** — Utility-first styling with light/dark theme support
- **JavaScript / TypeScript** — Clean, maintainable codebase
- **Google Gemini API (`@google/genai`)** — Server-side streaming AI generation
- **React Markdown (`react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js`)** — Markdown & syntax highlighting
- **Lucide React** — Crisp UI icons
- **Node.js / Express** — Server-side API integration in live AI Studio preview

---

## Installation Instructions

### Running the Next.js App Router Project (`/nextjs-app`)

1. Navigate into the Next.js project folder:
   ```bash
   cd nextjs-app
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure your environment variable (see **API Key Setup** below).
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Running the AI Studio Full-Stack Preview (Root)

```bash
npm install
npm run dev
```

---

## API Key Setup

1. Obtain a Google Gemini API key from [Google AI Studio](https://aistudio.google.com/).
2. Copy `.env.example` to `.env.local` (in `nextjs-app/`) or `.env` (in root):
   ```bash
   cp .env.example .env.local
   ```
3. Add your key to `.env.local`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```
4. **In AI Studio**: Open **Settings > Secrets** and set `GEMINI_API_KEY`. The server reads `process.env.GEMINI_API_KEY` securely on the backend—never exposed to browser code.

> **Security Reminder**: Never commit `.env` or `.env.local` files containing real API keys to GitHub. `.gitignore` excludes them automatically.

---

## GitHub Repository Instructions

To publish the Next.js project to GitHub for your assignment submission:

```bash
cd nextjs-app
git init
git add .
git status   # Verify .env.local is NOT listed
git commit -m "Initial commit: NOVA AI Chatbot with Next.js, Tailwind CSS, and Gemini API"
git branch -M main
git remote add origin https://github.com/<your-username>/nova-ai-chatbot.git
git push -u origin main
```

---

## Screenshots

> Add screenshots of your live application here before submitting your assignment:
> - **Welcome Screen (Light Mode)** — Suggested prompts and collapsible sidebar
> - **Active Chat & Code Highlighting (Dark Mode)** — Multi-turn conversation with syntax-highlighted code blocks and copy buttons
> - **Mobile View** — Responsive drawer navigation and message composer
