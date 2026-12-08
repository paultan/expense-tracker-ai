import { CATEGORIES, type Category, type ExpenseInput } from '@/types/expense';
import { isFutureDate } from './analytics';

export interface ExpenseFormValues {
  date: string;
  amount: string;
  category: Category | '';
  description: string;
}

export type ExpenseFormErrors = Partial<Record<keyof ExpenseFormValues, string>>;

export const MAX_AMOUNT = 1_000_000;
export const MAX_DESCRIPTION = 100;

export function validateExpense(v: ExpenseFormValues): ExpenseFormErrors {
  const errors: ExpenseFormErrors = {};

  if (!v.date) errors.date = 'Date is required.';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || Number.isNaN(Date.parse(v.date))) errors.date = 'Enter a valid date.';
  else if (isFutureDate(v.date)) errors.date = 'Date cannot be in the future.';
  else if (v.date < '1900-01-01') errors.date = 'Date is too far in the past.';

  const amountText = v.amount.trim().replace(/,/g, '');
  const amount = Number(amountText);
  if (!amountText) errors.amount = 'Amount is required.';
  else if (!/^\d*\.?\d*$/.test(amountText) || Number.isNaN(amount)) errors.amount = 'Enter a valid number.';
  else if (amount <= 0) errors.amount = 'Amount must be greater than zero.';
  else if (amount > MAX_AMOUNT) errors.amount = 'Amount must be $1,000,000 or less.';
  else if (!/^\d*(\.\d{0,2})?$/.test(amountText)) errors.amount = 'Use at most two decimal places.';

  if (!v.category) errors.category = 'Choose a category.';
  else if (!(CATEGORIES as readonly string[]).includes(v.category)) errors.category = 'Invalid category.';

  const desc = v.description.trim();
  if (!desc) errors.description = 'Description is required.';
  else if (desc.length < 2) errors.description = 'Description must be at least 2 characters.';
  else if (desc.length > MAX_DESCRIPTION) errors.description = `Keep it under ${MAX_DESCRIPTION} characters.`;

  return errors;
}

export function toExpenseInput(v: ExpenseFormValues): ExpenseInput {
  return {
    date: v.date,
    amount: Math.round(Number(v.amount.trim().replace(/,/g, '')) * 100) / 100,
    category: v.category as Category,
    description: v.description.trim().replace(/\s+/g, ' '),
  };
}
