# EcoLoop NFC Rewards

Mobile-first Next.js (App Router) + Tailwind CSS prototype for an NFC Recycling Reward Card system built for **Chrome on Android** using the **Web NFC API (`NDEFReader`)** and backed by **Google Cloud Firestore (`us-central1`)**.

## Hardware & Architecture Notes

- **Read-only NXP NTAG424 DNA integration:** No data is written to the physical NFC card.
- **User-gesture Web NFC:** `NDEFReader().scan()` is triggered strictly inside button click handlers (`Scan Card to Credit`, `Scan Card to Redeem`, and `Scan Card`).
- **UID Normalization:** `event.serialNumber` is normalized to uppercase colon-separated hex (e.g., `04:37:95:0A:E4:16:90`) and used as the document ID in Firestore `cards`.
- **Desktop Simulation Fallback:** Every scan modal includes a **Simulate Tap (04:37:95:0A:E4:16:90)** button for testing on desktop browsers without NFC hardware.

## Firestore Data Model (`us-central1`)

1. **`cards/{cardUid}`**
   - `householdName`: string (default `"Household #001 - Ramanagara"` for `04:37:95:0A:E4:16:90`)
   - `points`: number (default `0`)
   - `dailyEarned`: number (default `0`, capped at `100` pts/day)
   - `lastEarnedDate`: string (`YYYY-MM-DD`)
   - `lastUpdated`: `serverTimestamp()`
2. **`transactions/{autoId}`**
   - `cardId`: string
   - `type`: `"CREDIT" | "REDEEM"`
   - `categoryOrItem`: string
   - `pointsDelta`: number
   - `timestamp`: `serverTimestamp()`

## Local Setup

```bash
cd nfc-recycling-reward
npm install firebase lucide-react
cp .env.local.example .env.local
# Fill in NEXT_PUBLIC_FIREBASE_* values from your Firebase Web App
npm run dev
```

> **Note:** Web NFC on Chrome for Android requires **HTTPS** (deploy to Vercel or use an HTTPS tunnel such as `ngrok` / `cloudflared` when testing with a physical Android phone).
