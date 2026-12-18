# Leer Nederlands

Mobile-first PWA for learning Dutch phrases for the Inburgering A2 exam.

- **3-step ladder + FSRS**: each phrase needs 3 successful recalls (~10 min, next day, then graduation) before the
  FSRS forgetting-curve scheduler spaces it out (max 120 days).
- Phrases over isolated words, each with an editable keyword-method mnemonic.
- Dutch text-to-speech and speaking checks (Web Speech API; use Chrome on Android).
- All progress is stored locally in IndexedDB; works offline once installed.

```
npm install
npm run dev      # develop (LAN-accessible, for testing on a phone)
npm test         # scheduler tests
npm run build    # production build with service worker
```

Roadmap: AI phrase/mnemonic generation via a small key-holding proxy, writing practice with feedback,
retention-curve view, optional sync.
