import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { FinanceState, Transaction, Account, Category } from '@/types/finance';
import { seedAccounts, seedCategories, seedTransactions } from '@/services/seedData';

export const useFinanceStore = create<FinanceState>()(
    persist(
        (set) => ({
            accounts: seedAccounts,
            categories: seedCategories,
            transactions: seedTransactions,
            recurringRules: [],
            seasons: [],
            budgets: [],
            settings: {
                baseCurrency: 'MXN',
                defaultScope: 'PERSONAL'
            },

            // --- Atomic Transactions ---
            addTransaction: (t) => set((state) => ({
                transactions: [
                    { ...t, id: Math.random().toString(36).substring(2, 9) },
                    ...state.transactions
                ]
            })),

            updateTransaction: (id, fields) => set((state) => ({
                transactions: state.transactions.map(t => t.id === id ? { ...t, ...fields } : t)
            })),

            deleteTransaction: (id) => set((state) => ({
                transactions: state.transactions.filter(t => t.id !== id)
            })),

            // --- Atomic Accounts ---
            addAccount: (a) => set((state) => ({
                accounts: [...state.accounts, { ...a, id: Math.random().toString(36).substring(2, 9) }]
            })),

            updateAccount: (id, fields) => set((state) => ({
                accounts: state.accounts.map(a => a.id === id ? { ...a, ...fields } : a)
            })),

            deleteAccount: (id) => set((state) => ({
                accounts: state.accounts.filter(a => a.id !== id)
            })),

            // --- Atomic Categories ---
            addCategory: (c) => set((state) => ({
                categories: [...state.categories, { ...c, id: Math.random().toString(36).substring(2, 9) }]
            })),

            updateCategory: (id, fields) => set((state) => ({
                categories: state.categories.map(c => c.id === id ? { ...c, ...fields } : c)
            })),

            deleteCategory: (id) => set((state) => ({
                categories: state.categories.filter(c => c.id !== id)
            })),

            // --- Atomic Recurring Rules ---
            addRecurringRule: (r) => set((state) => ({
                recurringRules: [...state.recurringRules, { ...r, id: Math.random().toString(36).substring(2, 9) }]
            })),

            updateRecurringRule: (id, fields) => set((state) => ({
                recurringRules: state.recurringRules.map(r => r.id === id ? { ...r, ...fields } : r)
            })),

            deleteRecurringRule: (id) => set((state) => ({
                recurringRules: state.recurringRules.filter(r => r.id !== id)
            })),

            // --- Atomic Seasons ---
            addSeason: (s) => set((state) => ({
                seasons: [...state.seasons, { ...s, id: Math.random().toString(36).substring(2, 9) }]
            })),

            updateSeason: (id, fields) => set((state) => ({
                seasons: state.seasons.map(s => s.id === id ? { ...s, ...fields } : s)
            })),

            deleteSeason: (id) => set((state) => ({
                seasons: state.seasons.filter(s => s.id !== id)
            })),

            // --- Settings ---
            updateSettings: (newSettings) => set((state) => ({
                settings: { ...state.settings, ...newSettings }
            })),
        }),
        {
            name: 'finance-storage',
            storage: createJSONStorage(() => localStorage),
            version: 1,
            migrate: (persistedState: any, version: number) => {
                if (version === 0) {
                    // Initial version might be missing recurringRules, seasons, budgets
                    return {
                        ...persistedState,
                        recurringRules: persistedState.recurringRules ?? [],
                        seasons: persistedState.seasons ?? [],
                        budgets: persistedState.budgets ?? [],
                        settings: persistedState.settings ?? {
                            baseCurrency: 'MXN',
                            defaultScope: 'PERSONAL'
                        }
                    };
                }
                return persistedState;
            },
        }
    )
);

import { adjustDateForWeekend, isDateInActiveSeason, addInterval } from '@/lib/dateUtils';

// --- High Performance Selectors (Derived Data) ---

export const selectAllTransactionsInRange = (state: FinanceState, startDate: Date, endDate: Date): Transaction[] => {
    // 1. Manual Transactions
    const manual = state.transactions.filter(t => {
        const d = new Date(t.date);
        return d >= startDate && d <= endDate;
    });

    // 2. Generated Recurring Transactions
    const generated: Transaction[] = [];

    (state.recurringRules ?? []).filter(r => r.active).forEach(rule => {
        let current = new Date(rule.startDate);
        let count = 0;
        const ruleEndDate = rule.endDate ? new Date(rule.endDate) : null;

        while (true) {
            // Check limits
            if (rule.maxOccurrences && count >= rule.maxOccurrences) break;
            if (ruleEndDate && current > ruleEndDate) break;

            // Optimization: If current date is well beyond range, stop
            if (current > endDate) break;

            // Process if within range
            if (current >= startDate && current <= endDate) {
                let transactionDate = new Date(current);

                // Apply weekend adjustment
                if (rule.weekendAdjustment !== 'NO_ADJUSTMENT') {
                    transactionDate = adjustDateForWeekend(transactionDate, rule.weekendAdjustment);
                }

                // Season check
                const isAllowedBySeason = !rule.seasonDependent || isDateInActiveSeason(transactionDate, state.seasons ?? []);

                if (isAllowedBySeason) {
                    generated.push({
                        id: `gen-${rule.id}-${transactionDate.getTime()}`,
                        date: transactionDate.toISOString(),
                        description: rule.description,
                        amount: rule.amount,
                        type: rule.type,
                        accountId: rule.accountId,
                        toAccountId: rule.toAccountId,
                        categoryId: rule.categoryId,
                        currency: rule.currency,
                        scope: rule.scope
                    });
                }
            }

            // Move to next occurrence
            current = addInterval(current, rule.frequency, rule.interval, rule.dayOfMonth);
            count++;

            // Safety break for logic errors
            if (count > 1000) break;
        }
    });

    return [...manual, ...generated].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const selectAccountBalance = (state: FinanceState, accountId: string) => {
    // Note: Usually balances consider ALL transactions up to "now" or "infinity"
    // For this engine, we'll consider past manual + past generated up to today
    const now = new Date();
    const startOfTime = new Date(0);
    const allTx = selectAllTransactionsInRange(state, startOfTime, now);

    const account = state.accounts.find(a => a.id === accountId);
    if (!account) return 0;

    const relevantTransactions = allTx.filter(t => t.accountId === accountId || t.toAccountId === accountId);

    return relevantTransactions.reduce((acc, tx) => {
        if (tx.type === 'INCOME') {
            return tx.accountId === accountId ? acc + tx.amount : acc;
        }
        if (tx.type === 'EXPENSE') {
            return tx.accountId === accountId ? acc - tx.amount : acc;
        }
        if (tx.type === 'TRANSFER') {
            if (tx.accountId === accountId) return acc - tx.amount;
            if (tx.toAccountId === accountId) return acc + tx.amount;
        }
        return acc;
    }, account.initialBalance ?? 0);
};

export const selectMonthlyStats = (state: FinanceState, scope: 'PERSONAL' | 'BUSINESS') => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const monthlyTransactions = selectAllTransactionsInRange(state, startOfMonth, endOfMonth).filter(t => (t.scope ?? 'PERSONAL') === scope);

    const income = monthlyTransactions.filter(t => t.type === 'INCOME').reduce((a, b) => a + b.amount, 0);
    const expense = monthlyTransactions.filter(t => t.type === 'EXPENSE').reduce((a, b) => a + b.amount, 0);

    return {
        income,
        expense,
        balance: income - expense
    };
};
