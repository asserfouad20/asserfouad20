# Deploying EMS for free

This guide puts the whole app online (frontend, backend, database and email)
using only free plans. None of the services below needs a credit card.

| Part | Service | Free plan limits that matter here |
|---|---|---|
| Frontend (React) | Vercel Hobby | 100 GB transfer per month |
| Backend (Express API) | Vercel Hobby, as a function | 1M requests and 4 hours of CPU time per month |
| Database | MongoDB Atlas Free cluster | 512 MB storage, 100 operations per second |
| Email (optional) | Brevo free plan | 300 emails per day |
| Uptime check (optional) | UptimeRobot free plan | 50 monitors, checks every 5 minutes |

Notes before you start:

- Vercel Hobby is for personal, non-commercial projects. A portfolio project
  fits. A company using the app for real would need Vercel Pro ($20/month).
- Atlas pauses a free cluster after 30 days with no connections. The optional
  uptime check in step 7 prevents that. A paused cluster is resumed with one
  click in Atlas.
- Profile photos are stored in the database, because Vercel functions cannot
  keep files written at runtime. Photos are limited to 2 MB each, so 512 MB holds
  a few hundred of them.

## 1. Create the database (MongoDB Atlas)

1. Sign up at https://www.mongodb.com/cloud/atlas/register (Google login works).
2. Create a cluster and choose **Free**. Pick AWS and the region
   **N. Virginia (us-east-1)**: Vercel runs functions there by default, so the
   API and the database sit close together.
3. **Database Access** > Add New Database User. Choose password authentication,
   set a username and a long password, and keep the role "Read and write to any
   database". Avoid `@ : / ? # %` in the password, or URL-encode them later.
4. **Network Access** > Add IP Address > **Allow access from anywhere**
   (`0.0.0.0/0`). Vercel does not use fixed IP addresses, so this is required.
   The database is still protected by the username and password.
5. **Database** > Connect > Drivers. Copy the connection string and add the
   database name `ems` after `.mongodb.net/`:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/ems?retryWrites=true&w=majority
   ```

   This is your `MONGO_URL`.

## 2. Create the first admin account

Run this once on your computer, from `ems/Backend`, with your Atlas URL:

```bash
cd ems/Backend
npm install
MONGO_URL="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/ems?retryWrites=true&w=majority" node scripts/createAdmin.js
```

On Windows PowerShell:

```powershell
cd ems/Backend
npm install
$env:MONGO_URL="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/ems?retryWrites=true&w=majority"; node scripts/createAdmin.js
```

This creates `admin@example.com` with the password `admin123`. The site will be
public, so change this password in Settings right after your first login.

## 3. Generate a JWT secret

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the output. This is your `JWT_KEY`. Keep it private.

## 4. Deploy the backend (Vercel)

1. Go to https://vercel.com/new and import the `employee-management-system`
   repository.
2. Project name: for example `ems-api`.
3. **Root Directory**: click Edit and choose `ems/Backend`. Vercel detects
   Express by itself.
4. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `MONGO_URL` | the Atlas connection string from step 1 |
   | `JWT_KEY` | the secret from step 3 |
   | `NODE_ENV` | `production` |
   | `COMPANY_NAME` | your company name (printed on payslips) |

5. Click **Deploy**. When it finishes, copy the domain Vercel shows, for
   example `https://ems-api.vercel.app`.
6. Check it: open `https://ems-api.vercel.app/api/health` in the browser. You
   should see `{"success":true,"status":"ok"}`.

## 5. Point the frontend at the backend

The frontend is the existing Vercel project for this repository.

1. Open that project > **Settings** > **Environment Variables**.
2. Add `REACT_APP_API_URL` with the backend URL from step 4, without a slash at
   the end, for example `https://ems-api.vercel.app`. Enable it for Production
   and Preview.
3. **Deployments** > the latest deployment > **Redeploy**. React reads this
   value at build time, so a redeploy is needed.
4. Copy the frontend's domain, for example `https://your-ems.vercel.app`.

## 6. Connect the backend back to the frontend

In the backend project (`ems-api`) > Settings > Environment Variables, add:

| Name | Value |
|---|---|
| `FRONTEND_URL` | the frontend domain, for example `https://your-ems.vercel.app` (used in password reset emails) |
| `CORS_ORIGIN` | the same frontend domain (only this site may call the API) |

Then redeploy the backend (Deployments > Redeploy).

Open the frontend, log in as the admin, and change the admin password.

## 7. Optional: keep the database awake

1. Sign up at https://uptimerobot.com (free plan).
2. Add a monitor: type HTTP(s), URL `https://ems-api.vercel.app/api/health`,
   interval 5 minutes.

The check connects to the database every 5 minutes, so Atlas never sees 30
idle days, and you get an email if the site goes down. It uses about 9,000 of
Vercel's 1M free requests per month.

## 8. Optional: email (password reset, leave decisions)

Without email settings the app works fine, but "Forgot password" cannot send a
link and leave decisions are only shown in the app.

1. Sign up at https://www.brevo.com (free plan).
2. **Senders, Domains & Dedicated IPs** > Senders > add the address you want to
   send from and confirm it from your inbox.
3. **SMTP & API** > SMTP tab > generate an SMTP key. The page also shows your
   SMTP login.
4. Add these to the backend project's environment variables, then redeploy:

   | Name | Value |
   |---|---|
   | `SMTP_HOST` | `smtp-relay.brevo.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | the SMTP login from Brevo |
   | `SMTP_PASS` | the SMTP key from Brevo |
   | `MAIL_FROM` | `EMS <the-sender-you-confirmed@example.com>` |

5. Test it with "Forgot password?" on the login page.

## Troubleshooting

- **`/api/health` says "database unavailable"**: check `MONGO_URL` (user,
  password, `/ems` in the path) and that Network Access allows `0.0.0.0/0`. If
  the cluster was paused, resume it in Atlas.
- **Login fails with a network or CORS error**: `CORS_ORIGIN` must match the
  frontend domain exactly, with `https://` and no slash at the end. Also check
  that `REACT_APP_API_URL` is set and the frontend was redeployed.
- **The frontend still calls an old URL**: redeploy the frontend after changing
  `REACT_APP_API_URL`.
- **Emails are not arriving**: check the backend logs in Vercel (project >
  Logs) for `sendMail error`, and that `MAIL_FROM` is a confirmed Brevo sender.
- **The first request after a while is slower**: a new function instance
  connects to the database first. It takes about a second.

## Running locally

Nothing changes for local development:

```bash
cd ems/Backend && npm install && npm start   # API on http://localhost:5000
cd ems && npm install && npm start           # app on http://localhost:3000
```
