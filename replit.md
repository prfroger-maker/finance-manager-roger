# Personal Finance Manager

## Overview

A full-stack personal finance management web app with PayPal integration, installment tracking, recurring bills, savings goals, and a budget planner.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod resolvers

## Features

1. **Dashboard** — Monthly summary, income vs expenses chart, category breakdown pie chart, 6-month trend, upcoming payments, recent transactions
2. **Income** — Track salary, side income, refunds, gifts
3. **Expenses** — Track with categories and payment methods
4. **Installments** — PayPal, Klarna, credit card, store financing installment tracking
5. **Recurring Bills** — Monthly bills with paid/unpaid tracking
6. **PayPal** — Transaction list + CSV import from PayPal export
7. **Savings Goals** — Progress bars toward financial goals
8. **Budget** — Monthly budget with per-category limits and spending alerts

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── finance-app/        # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas
│   └── db/                 # Drizzle ORM schema + DB connection
│       └── src/schema/
│           ├── income.ts
│           ├── expenses.ts
│           ├── installments.ts
│           ├── recurring_bills.ts
│           ├── paypal_transactions.ts
│           ├── savings_goals.ts
│           └── budget.ts
```

## API Routes

All routes served at `/api/`:

- `GET /api/dashboard` — Dashboard summary data
- `GET/POST /api/income` — Income CRUD
- `GET/POST /api/expenses` — Expense CRUD
- `GET/POST /api/installments` — Installment CRUD
- `GET/POST /api/recurring-bills` — Recurring bill CRUD
- `GET/POST /api/paypal-transactions` — PayPal transaction CRUD
- `POST /api/paypal-transactions/import-csv` — CSV import
- `GET/POST /api/savings-goals` — Savings goal CRUD
- `GET/POST /api/budget` — Monthly budget upsert

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Codegen

Run `pnpm --filter @workspace/api-spec run codegen` to regenerate API client and Zod schemas from the OpenAPI spec.

## Database Migrations

Run `pnpm --filter @workspace/db run push` to sync schema changes.
