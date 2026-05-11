# ማህበር ኪራይ (Mahber Kiray)

A modern platform connecting Ethiopian farmers with machinery owners. Rent tractors, drones, and other agricultural machinery with ease.

## 🚀 Getting Started

This is a **React + TypeScript** web application built with **Vite** and **Tailwind CSS**. It uses **Firebase** for its database and authentication.

### Prerequisites

- [Node.js](https://nodejs.org/) (Version 18 or higher)
- [npm](https://www.npmjs.com/) (usually comes with Node.js)

### Installation

1. **Extract the ZIP file** to your preferred folder.
2. **Open a terminal** (Command Prompt, PowerShell, or Terminal) in that folder.
3. **Install dependencies**:
   ```bash
   npm install
   ```

### Running the App Locally

To start the development server:
```bash
npm run dev
```
Once started, open your browser to the URL shown in the terminal (usually `http://localhost:3000`).

### Production Build & Deployment

To create a optimized production build:
```bash
npm run build
```

To start the production server (useful for platforms like Render or Heroku):
```bash
npm start
```

**Deployment Settings:**
- **Build Command**: `npm run build`
- **Start Command**: `npm start`
- **Port**: The server automatically uses `process.env.PORT` as required by cloud platforms.

## 📁 Project Structure

- `src/`: Contains all the TypeScript source code.
  - `App.tsx`: Main application logic and routing.
  - `components/`: UI components (Marketplace, User Portal, Sidebar, etc.).
  - `firebase.ts`: Configuration for the database connection.
- `package.json`: List of all software dependencies (replaces `requirements.txt`).
- `vite.config.ts`: Configuration for the build system.
- `firestore.rules`: Security rules for the database.

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Icons**: Lucide React
- **Animations**: Motion (framer-motion)
- **Database**: Firebase Firestore
- **Auth**: Firebase Authentication

## 📝 Important Notes

- **API Keys**: This app uses Firebase. Ensure your `firebase-applet-config.json` contains valid credentials if you plan to host this independently.
- **Independence**: This version of the app does **not** requires a Gemini API key and is fully functional as a transactional marketplace.
