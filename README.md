# FitFlow AI — MVP

AI-powered fitness & nutrition coach for African lifestyles.

---

## 🚀 Run on Your Phone (Local Network Testing)

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Install dependencies
```bash
cd fitflow-mvp
npm install
```

### Step 3 — Start the dev server
```bash
npm run dev
```

You'll see something like:
```
  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.1.5:5173/
```

### Step 4 — Open on your phone
Make sure your phone and computer are on the **same Wi-Fi network**.
Open the **Network** URL (e.g. `http://192.168.1.5:5173`) in your phone's browser (Chrome or Safari).

### Step 5 — Add to Home Screen (optional, makes it feel native)
- **Android (Chrome):** Tap ⋮ menu → "Add to Home screen"
- **iPhone (Safari):** Tap Share → "Add to Home Screen"

---

## 📦 Build for Production
```bash
npm run build
```
Output goes to `dist/` — deploy to Vercel, Netlify, or any static host.

---

## 🔑 AI Features
The AI workout & meal generators use the Anthropic API. In production, add your API key to a backend proxy — never expose it client-side.

## 📱 Tech Stack
- React 18 + Vite
- Recharts (progress charts)
- Lucide React (icons)
- CSS variables (dark theme)
- LocalStorage (user data persistence)

