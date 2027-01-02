# StayWise Production Deployment Guide (Render + Vercel + MongoDB Atlas)

## Architecture
- **Frontend**: Vercel (`frontend/` root directory, Vite SPA with `vercel.json` fallback)
- **Backend**: Render (`backend/` root directory, `render.yaml` Blueprint)
- **Database**: MongoDB Atlas

---

## Step 1: Deploy Backend on Render
1. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service** (or **Blueprint** using `render.yaml`).
2. Connect GitHub repo: `Jyotichaubey01/Hostel_mangement_system` (branch `main`).
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Add Environment Variables in Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = `<your MongoDB Atlas connection string>`
   - `JWT_SECRET` = `<strong random secret>`
   - `CORS_ORIGIN` = `http://localhost:5173` (you will update this with your Vercel URL in Step 4)
   - *(Optional)* `GEMINI_API_KEY` = `<your Gemini API key>`
5. In **MongoDB Atlas → Network Access**, allow Render's outbound IPs (or `0.0.0.0/0` for dynamic Render IPs) so the backend can connect.
6. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{"status":"ok","dbConnected":true,...}`.

---

## Step 2: Deploy Frontend on Vercel
1. Go to [Vercel Dashboard](https://vercel.com/new) → **Import Git Repository** → `Jyotichaubey01/Hostel_mangement_system`.
2. Configure Project:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable in Vercel:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
4. Click **Deploy** and note your live Vercel URL (e.g., `https://staywise-hostel.vercel.app`).

---

## Step 3: Link CORS & Redeploy
1. In **Render → Environment**, update:
   - `CORS_ORIGIN` = `https://staywise-hostel.vercel.app,http://localhost:5173`
2. Save changes (Render will auto-redeploy).

---

## Step 4: Production Verification Checklist
- Open `https://staywise-hostel.vercel.app/login`
- Test **Student**, **Warden**, and **Director** logins
- Verify Room Allocation, Mother Teresa Girls Hostel Floor Map, Attendance, Leave, Visitor, Mess, Complaints, Notifications, and StayWise Assistant
- Test on mobile viewport & install PWA ("Install App" / Add to Home Screen)
