import { Account, Category, Transaction } from "@/types/finance";

export const seedAccounts: Account[] = [
    { id: '1', name: 'Efectivo', initialBalance: 1000, currency: 'MXN', type: 'CASH', color: '#4ade80', scope: 'PERSONAL', active: true },
    { id: '2', name: 'BBVA Nómina', initialBalance: 25000, currency: 'MXN', type: 'BANK', color: '#3b82f6', scope: 'PERSONAL', active: true },
    { id: '3', name: 'Empresa Santander', initialBalance: 150000, currency: 'MXN', type: 'BANK', color: '#f87171', scope: 'BUSINESS', active: true },
    { id: '4', name: 'Visa Gold', initialBalance: 0, currency: 'MXN', type: 'CREDIT_CARD', color: '#f59e0b', scope: 'PERSONAL', active: true },
];

export const seedCategories: Category[] = [
    { id: 'c1', name: 'Alimentación', icon: 'solar:hamburger-chair-linear', color: '#ef4444', type: 'EXPENSE' },
    { id: 'c2', name: 'Sueldo', icon: 'solar:hand-money-linear', color: '#22c55e', type: 'INCOME' },
    { id: 'c3', name: 'Transporte', icon: 'solar:bus-linear', color: '#3b82f6', type: 'EXPENSE' },
    { id: 'c4', name: 'Entretenimiento', icon: 'solar:clapperboard-play-linear', color: '#a855f7', type: 'EXPENSE' },
    { id: 'c5', name: 'Ventas', icon: 'solar:bag-linear', color: '#10b981', type: 'INCOME' },
    { id: 'c6', name: 'Servicios Cloud', icon: 'solar:cloud-linear', color: '#6366f1', type: 'EXPENSE' },
];

export const seedTransactions: Transaction[] = [
    {
        id: 't1',
        date: new Date().toISOString(),
        description: 'Sueldo Quincena',
        amount: 8500,
        type: 'INCOME',
        accountId: '2',
        categoryId: 'c2',
        currency: 'MXN',
        scope: 'PERSONAL'
    }
];
