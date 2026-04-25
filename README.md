# Publican AI — Ghana Customs Risk-Scoring Platform

A full-stack Next.js application implementing Ghana's redesigned Publican AI customs valuation system. Two user roles: **Importer** (files declarations, tracks status, submits appeal evidence) and **GRA Reviewer** (works a queue, records decisions, views SHAP explanations).

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Database**: SQLite (via Prisma ORM) — swap to PostgreSQL by changing `provider` in `prisma/schema.prisma`
- **Auth**: NextAuth.js v4 (CredentialsProvider, JWT strategy)
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts (SHAP horizontal bar charts)
- **ML**: Mock scoring layer (`lib/mockML.ts`)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client and create database
npx prisma generate
npx prisma db push

# 3. Seed with demo data (2 users, 10 declarations)
npx prisma db seed

# 4. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Demo Credentials

| Role     | Email                    | Password    |
|----------|--------------------------|-------------|
| Importer | `importer@example.com`   | `password123` |
| Reviewer | `reviewer@gra.gov.gh`    | `password123` |

## Pages

| Route | Role | Description |
|-------|------|-------------|
| `/login` | Public | Authentication page |
| `/dashboard` | Importer | Declaration stats + recent declarations table |
| `/declarations/new` | Importer | 3-step declaration form with live risk estimate |
| `/declarations/[id]` | Importer | Detail view with SHAP chart + appeal CTA |
| `/appeals/[id]` | Importer | File upload, OCR result, SLA countdown |
| `/reviewer/queue` | Reviewer | Filterable queue sorted by SLA urgency |
| `/reviewer/declarations/[id]` | Reviewer | Full review panel with decision form |

## API Routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/declarations` | Create declaration (with mock scoring) |
| GET | `/api/declarations/[id]` | Get declaration detail |
| PATCH | `/api/declarations/[id]/review` | Reviewer decision (REVIEWER only) |
| POST | `/api/appeals/[id]/upload` | Upload evidence + mock OCR |
| GET | `/api/reviewer/queue` | Flagged declarations queue (REVIEWER only) |
| GET | `/api/enrich` | Mock enrichment data |
| GET | `/api/score` | Mock risk scoring |

## Architecture

The system separates **fraud risk scoring** from **value determination**:

1. **Data Enrichment Pipeline** — transforms 5-field ICUMS declaration into 40-60 feature vector
2. **Risk Scoring Engine** — XGBoost-style model outputs calibrated 0.0-1.0 risk score with SHAP explanations
3. **Three-Track Routing** — GREEN (<0.25, auto-approve), AMBER (0.25-0.65, doc review), RED (>0.65, physical exam)
4. **Transparency & Appeal API** — machine-readable explanations, OCR document processing, SLA-enforced review queues
5. **Feedback Loop** — every disposition feeds back into model retraining

## Switching to PostgreSQL

1. Update `prisma/schema.prisma`: change `provider = "sqlite"` to `provider = "postgresql"`
2. Update `.env`: set `DATABASE_URL="postgresql://user:pass@localhost:5432/publican"`
3. Run `npx prisma migrate dev`
4. Run `npx prisma db seed`
