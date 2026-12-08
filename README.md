# Expense Tracker

A personal expense tracker built with Next.js 14 (App Router), TypeScript and Tailwind CSS. Data is stored in your browser's `localStorage`.

## Run it

```bash
npm install        # first time only
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Other scripts: `npm run lint`, `npm run typecheck`.

## Features

- **Dashboard:** total, this-month (vs last month), daily average and top-category cards; a 6-month spending bar chart; a category donut (this month or all time); recent expenses.
- **Expenses page:** search, filters for category and date range, sorting, paginated list (a table on desktop, cards on mobile), and a running total.
- **Add / edit / delete:** a modal form with validation. Deleting asks for confirmation and offers Undo.
- **CSV export:** exports exactly the list you've filtered to, and opens cleanly in Excel.
- **Sample data:** on an empty dashboard, click "Load sample data" to try the app.

## Project layout

```
src/
  app/            routes: / (dashboard), /expenses, error and 404 pages
  components/     UI: dashboard/, expenses/, ui/ primitives, ExpenseForm, Navbar
  context/        ExpensesContext (data + persistence), ExpenseActionsContext (modals), ToastContext
  lib/            analytics, validation, csv, storage, formatting, sample data
  types/          Expense types and categories
```
