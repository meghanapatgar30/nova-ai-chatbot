# NOVA AI – Your Intelligent Assistant (Next.js App Router)

A general-purpose AI chatbot built with **Next.js (App Router)**, **React**, **Tailwind CSS**, **JavaScript**, and the official **Google GenAI SDK (`@google/genai`)**.

## Features

- **Server-Side Gemini Streaming (`app/api/chat/route.js`)**: Uses `@google/genai` (`gemini-4-hydrogen`) with full conversation context and system instructions.
- **Multi-Conversation History (`localStorage`)**: Create, switch, delete individual chats, or clear all conversation history across page reloads.
- **Markdown & Syntax Highlighting**: Renders headings, lists, tables, inline code, and syntax-highlighted code blocks with a **Copy code** button.
- **Message Actions**: Copy AI responses, **Regenerate** replies, and **Retry** on API or network errors.
- **Responsive UI & Themes**: Collapsible sidebar, mobile drawer, Light & Dark theme toggle, auto-resizing multiline composer (`Enter` to send, `Shift + Enter` for newline), and empty input validation.

## Technologies Used

- Next.js (App Router)
- React & JavaScript
- Tailwind CSS v4
- Google Gemini API (`@google/genai`)
- `react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js`
- `lucide-react`

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
3. Add your Gemini API key in `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## GitHub Repository Instructions

```bash
git init
git add .
git commit -m "Add NOVA AI chatbot built with Next.js and Gemini API"
git branch -M main
git remote add origin https://github.com/<your-username>/nova-ai-chatbot.git
git push -u origin main
```

## Screenshots

- Welcome Screen (Light & Dark themes)
- Conversation with Markdown & Code Highlighting
- Responsive Mobile View
