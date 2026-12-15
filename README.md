# Recallora — AI Clinic Booking & Patient Recall SaaS

**Fill every chair. Cut every no-show.**

Recallora helps clinics (dental, skin, physio, salon-wellness) fill
appointments and stop no-shows: patients book online in under a minute,
pay a small deposit, get WhatsApp/SMS reminders, cancellations refill
from the waitlist, and old patients are recalled automatically.

## Run locally
Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy to Netlify
1. Unzip `recallora-code.zip`.
2. Netlify → Add new site → Deploy manually → drag the `recallora-code` folder.
3. Site name suggestion: `mo-recallora` → `https://mo-recallora.netlify.app/`

Or push this folder to GitHub and import the repo in Netlify
(publish directory: `.` — already set in `netlify.toml`).

## What's inside
- Premium animated landing page (hero booking card, floating cards,
  stats, features, comparison, pricing $99/$199/$299, FAQ)
- Public patient booking: service → doctor/real slots → details +
  deposit → confirmation code; manage/reschedule/cancel; waitlist join;
  Ask AI chat answering from clinic knowledge
- Login, sign up your own clinic, one-click Demo Owner / Doctor /
  Front Desk with role restrictions, forgot password
- Dashboard KPIs + charts, calendar day/week with doctor columns,
  manual booking, statuses, waitlist auto-offer on cancellation
- Patients CRM, reminder rules/templates/delivery log, recall
  campaigns, no-show recovery
- Payments: deposits, refunds, invoices, plan switching
- Reviews with AI reply drafts and unhappy-patient alerts
- Services/doctors/branches/booking-rules setup, analytics with
  peak-hours heatmap, integrations (Callora bundle, Google Calendar,
  WhatsApp, Stripe, Zapier), notifications, settings, demo reset
- Mobile bottom tabs, responsive, reduced-motion respected

## Honest demo limits
This standalone build is **static HTML/CSS/JS with localStorage**:
- Data lives in one browser only — not shared between users/devices,
  and passwords are demo-grade (never use real passwords here).
- Payments, WhatsApp/SMS/email, plan billing and integrations are
  **simulated and labelled** in the UI. No real card is charged and
  no real message is sent.
- Demo clinic (BrightSmile Dental Studio) and all patients are fictional.

## Production path (earning version)
- Next.js + Supabase (Auth, Postgres, Storage, RLS) for multi-clinic
  accounts and shared data
- Stripe for deposits, prepay, refunds and SaaS billing
- Twilio WhatsApp/SMS for reminders, recall and waitlist offers
- Google Calendar two-way sync; Callora AI voice receptionist bundle
  so phone bookings land in the same calendar
- Server-side OpenAI/Claude for the Ask AI assistant
- API keys only in hosting environment settings — never in chat or code

## Structure
```
index.html
css/styles.css
js/data.js      seed data + AI knowledge
js/app.js       app logic (landing, booking, auth, workspace)
assets/recallora-logo.png
netlify.toml
```
