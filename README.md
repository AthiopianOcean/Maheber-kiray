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

## 🚀 How to Launch on GitHub & Render

Since you are using the web browser (no terminal), follow these exact steps:

### Part 1: GitHub (Hosting your code)
1. **Download the Project**: In AI Studio, go to the top right menu and select **Export > Download as ZIP**.
2. **Extract the ZIP**: Unzip the folder on your computer.
3. **Create a GitHub Repo**:
   - Go to [GitHub](https://github.com/new).
   - Name your repository (e.g., `mahber-kiray`).
   - Click "Create repository".
4. **Upload the Files**:
   - On the new repo page, click the link that says **"uploading an existing file"**.
   - **Important**: Open your unzipped project folder on your computer. Select **EVERYTHING** inside it (all files and folders like `src`, `public`, `package.json`, etc.) and drag them directly into the GitHub upload area.
   - Wait for it to finish and click **"Commit changes"**.

### Part 2: Render (Launching the live site)
1. **Sign up/Login** at [Render.com](https://render.com).
2. **Create a New Web Service**:
   - Click "New" > "Web Service".
   - Connect your GitHub account and select the `mahber-kiray` repository you just created.
3. **Configure Settings**:
   - **Runtime**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
4. **Deploy**:
   - Click "Create Web Service". 
   - Render will build your app and give you a link (e.g., `mahber-kiray.onrender.com`).

---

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
