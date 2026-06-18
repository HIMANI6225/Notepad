# Fullstack Notes App

A production-ready Notes application inspired by Android Material Design 3. Built with a React frontend and a Node.js/SQLite backend, featuring tagging, multilingual UI, audio dictation, and a rich text editor.

## Setup and Run Instructions

This project is divided into two separate folders: `frontend` and `backend`. You will need two terminal windows to run them concurrently.

### 1. Start the Backend
```bash
cd backend
npm install
node server.js
```
The backend will run on `http://localhost:3001` and automatically initialize the SQLite database (`notes.db`).

### 2. Start the Frontend
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
The frontend will run on `http://localhost:5173`. Open this URL in your browser to view the app.

---

## Technology Stack Used

- **Frontend**: React (via Vite), Tailwind CSS for Material Design 3 styling, `lucide-react` for modern iconography, `react-quill-new` for Rich Text Editing, and `axios` for data fetching.
- **Backend**: Node.js, Express.js framework, and `sqlite3` for a lightweight, serverless relational database.
- **APIs**: Native Browser Web Speech API for the multilingual audio dictation functionality.

---

## Assumptions Made During Development

1. **Local Environment**: Assumed a local development environment running on default ports (3001 for API, 5173 for frontend client).
2. **Single User / Local Auth**: Assumed a single-user application focus for this iteration; there is no complex JWT authentication or multi-tenant database partitioning.
3. **Browser Compatibility**: Assumed the user is utilizing a modern browser (like Chrome, Edge, or Safari) that supports the native `window.SpeechRecognition` API for the audio dictation feature.
4. **Rich Text Storage**: Assumed storing raw HTML strings in the SQLite database was acceptable over converting to structured JSON blocks, allowing for a drop-in integration with `react-quill`.

---

## AI Tools Note

**Which AI tools were used:** 
This project was developed end-to-end using the **Antigravity IDE** powered by Gemini, acting as an autonomous pair-programmer and UI/UX designer.

**How they helped during development:**
The AI handled the heavy lifting of project scaffolding, dependency management, and architecture. It independently drafted the backend database schemas, implemented a cohesive Material Design 3 aesthetic purely using Tailwind utility classes without relying on heavy component libraries, and successfully linked complex APIs (wiring the browser's Web Speech API into the React state of a third-party Rich Text Editor). It also autonomously debugged React 19 compatibility issues by migrating to a community fork of the text editor package.

**Challenges encountered:**
The main challenge encountered was integrating the audio dictation seamlessly into the Rich Text Editor. Standard text areas allow simple string concatenation, but appending raw spoken text to a rich HTML state could corrupt the formatting. The AI solved this by utilizing the editor's internal API (`getSelection` and `insertText`) to insert dictated words precisely at the cursor location. Furthermore, we encountered local Git Authentication issues (403 Permission Denied) due to conflicting cached Windows Credentials, which the AI bypassed by executing commands to clear the legacy `cmdkey` cache, forcing a fresh GitHub OAuth prompt.
