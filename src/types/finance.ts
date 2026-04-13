export type Currency = 'USD' | 'EUR' | 'MXN' | 'GBP';

export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

export type Scope = 'PERSONAL' | 'BUSINESS';

export interface Account {
    id: string;
    name: string;
    initialBalance: number; // Derived balance will be calculated as initialBalance + sum(transactions)
    currency: Currency;
    type: 'CASH' | 'BANK' | 'CREDIT_CARD';
    color: string;
    scope: Scope;
    active: boolean;
}

export interface Category {
    id: string;
    name: string;
    icon: string;
    color: string;
    type: TransactionType;
    parentId?: string;
}

export interface Transaction {
    id: string;
    date: string;
    description: string;
    amount: number;
    type: TransactionType;
    accountId: string;
    toAccountId?: string; // Used strictly for TRANSFER type
    categoryId: string;
    currency: Currency;
    scope: Scope;
}

export type RecurrenceFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export type WeekendAdjustment = 'NO_ADJUSTMENT' | 'PREVIOUS_FRIDAY' | 'NEXT_MONDAY';

export interface RecurringTransaction extends Transaction {
    ruleId: string;
    isGenerated: boolean;
}

export interface Season {
    id: string;
    name: string;
    startDate: string; // ISO string
    endDate: string;   // ISO string
    active: boolean;
}

export interface RecurringRule {
    id: string;
    description: string;
    amount: number;
    type: TransactionType;
    accountId: string;
    toAccountId?: string;
    categoryId: string;
    currency: Currency;
    scope: Scope;

    // Recurrence logic
    frequency: RecurrenceFrequency;
    interval: number; // Every X weeks/months
    startDate: string;
    endDate?: string;
    maxOccurrences?: number;
    dayOfMonth?: number; // 1-31, for monthly
    dayOfWeek?: number;  // 0-6, for weekly

    weekendAdjustment: WeekendAdjustment;
    seasonDependent: boolean;
    active: boolean;
}

export interface Budget {
    id: string;
    categoryId: string;
    amount: number;
    period: 'MONTHLY' | 'YEARLY';
}

export interface Settings {
    baseCurrency: Currency;
    defaultScope: Scope;
}

export interface FinanceState {
    accounts: Account[];
    categories: Category[];
    transactions: Transaction[];
    recurringRules: RecurringRule[];
    seasons: Season[];
    budgets: Budget[];
    settings: Settings;

    // CRUD Actions (Atomic)
    addTransaction: (t: Omit<Transaction, 'id'>) => void;
    updateTransaction: (id: string, t: Partial<Transaction>) => void;
    deleteTransaction: (id: string) => void;

    addAccount: (a: Omit<Account, 'id'>) => void;
    updateAccount: (id: string, a: Partial<Account>) => void;
    deleteAccount: (id: string) => void;

    addCategory: (c: Omit<Category, 'id'>) => void;
    updateCategory: (id: string, c: Partial<Category>) => void;
    deleteCategory: (id: string) => void;

    addRecurringRule: (r: Omit<RecurringRule, 'id'>) => void;
    updateRecurringRule: (id: string, r: Partial<RecurringRule>) => void;
    deleteRecurringRule: (id: string) => void;

    addSeason: (s: Omit<Season, 'id'>) => void;
    updateSeason: (id: string, s: Partial<Season>) => void;
    deleteSeason: (id: string) => void;

    updateSettings: (s: Partial<Settings>) => void;
}
