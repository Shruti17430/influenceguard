# InfluenceGuard Frontend

React + Vite + Ant Design(installed) + Recharts.

## Run
    npm install
    npm run dev

## Backend connect karna
`.env` me:
    VITE_API_URL=http://<backend-ip>:8000
    VITE_USE_MOCK=false     # true = demo data, false = real FastAPI

Saare endpoint paths `src/utils/constants.js` ke `ENDPOINTS` me hain.
Har service (`src/services/*.js`) pehle real API try karti hai, fail ho to mock data pe fallback.
Login demo: kuch bhi username/password (mock mode).
