# Rojmel Ledger

First milestone for the jewellery business app:

- People management with roles
- Read-only daily dashboard page
- Date-wise rojmel entry screen
- Wholesaler, karigar, and customer balance page
- Order management page
- Old gold page with linked ledger cash-out
- Daily ledger view with separate in and out columns
- Supabase-ready storage with local fallback for development

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and add your Supabase values if available.

3. Start the app:

```bash
npm run dev
```

If Supabase env vars are missing, the app uses browser local storage so flows can still be tested.

## Current scope

- Add people and assign a role like wholesaler, karigar, customer, expense, or custom
- Add rojmel transactions by date
- Add wholesaler, karigar, and customer balance entries with gold purity and 995 fine conversion
- Add orders with assignment, labels, image upload, and status tracking
- Add old gold purchases and automatically push amount given into ledger cash out
- Track `cash in`, `cash out`, `gold in`, `gold out`
- Pick a transaction category and short code
- See that day's transactions in left-side in and right-side out pattern
- View total cash and gold in and out for the selected day
- Maintain pending cash and pending metal automatically for wholesaler, karigar, and customer entries

## Suggested Supabase tables

Use the SQL in `supabase/schema.sql` to create the initial schema.
