# Stock Direction Predictor — MERN + Python ML

## Milestones done so far

### 1. Working skeleton
### 2. MongoDB wired in
### 3. Python ML microservice — real model, verified end-to-end
### 4. Resolution job + accuracy dashboard
(see git history / prior notes for details on these)

### 5. Real price data source — NEW
- `ml-service/data_source.py` now tries **yfinance (real Yahoo Finance
  data)** first, and falls back to the synthetic generator only if the
  real fetch fails for any reason (network issue, bad ticker, rate limit).
- The `/predict/:ticker` response's `note` field now honestly reports
  which source was actually used for that request — `"real"` or
  `"synthetic (real data unavailable)"` — so you always know what you're
  looking at, no guessing.
- **What I verified:** the fallback logic itself — confirmed the real
  fetch fails cleanly and falls through to synthetic without crashing,
  and the full pipeline (features → model → prediction) still works
  correctly on the fallback path. Also confirmed the accurate source
  reporting.
- **What I could NOT verify:** the real yfinance path itself. This
  sandbox's network blocks Yahoo Finance's servers directly (confirmed —
  got an explicit "host not in allowlist" error). This should work fine
  on your machine or a normal cloud host with open internet — **this is
  the one thing you need to test yourself** to close this milestone out.
  Just run the app locally and check that a prediction's `note` field
  says `"real"` instead of `"synthetic..."`.

## Run it locally (3 terminals)

### 1. ML service
cd ml-service
pip install -r requirements.txt
python3 app.py
# runs on http://localhost:5001

### 2. Server
cd server
npm install
npm run dev

### 3. Client
cd client
npm install
npm run dev

## Testing real data locally
curl http://localhost:5001/predict/AAPL
Check the "note" field in the response — if it says "real", you're
pulling actual Yahoo Finance data. If it says "synthetic (real data
unavailable)", something's blocking the connection (check your internet,
or that yfinance installed correctly).

## What's left
1. Deploy: Vercel/Netlify (client), Render/Railway (server + ML service),
   MongoDB Atlas (db). This is the last piece — mostly following steps
   rather than new engineering, since everything else is built and tested.
