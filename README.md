# FinanzasAPP 🚀

FinanzasAPP is a professional, high-performance financial management web application built with **Next.js 16**, **React 19**, and **Tailwind CSS 4**. It provides a comprehensive suite of tools for tracking personal and business finances, featuring a powerful recurring transactions engine, dynamic balance calculations, and seasonal budget management.

## ✨ Key Features

### 🏦 Account Management
- Support for multiple account types: **Cash, Bank, and Credit Cards**.
- Automated derived balance calculation (Initial Balance + Transactions).
- Multi-currency support (**MXN, USD, EUR, GBP**).
- Personal and Business scope separation.

### 🔄 Advanced Recurring Transactions
- **Dynamic Generation**: Recurring transactions are generated on-the-fly, avoiding database bloat while allowing for future projection.
- **Flexible Frequencies**: Daily, Weekly, Monthly, and Yearly intervals.
- **Weekend Adjustments**: Smart handling of transactions falling on weekends (Previous Friday or Next Monday).
- **Season Dependency**: Rules can be linked to specific "Work Seasons," automatically pausing during off-seasons.

### 📊 Dashboard & Analytics
- Real-time financial overview with **ApexCharts** visualization.
- Monthly stats (Income, Expense, Balance) per scope.
- Categorized spending breakdown.

### 📅 Smart Date Utilities
- Custom weekend adjustment logic.
- Intelligent interval addition (handling differing month lengths).
- Seasonal active/inactive checking.

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **UI Logic**: [React 19](https://react.dev/)
- **State Management**: [Zustand 5](https://github.com/pmndrs/zustand) with Persistence & Migration.
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Components**: [Radix UI](https://www.radix-ui.com/) primitives.
- **Icons**: [Lucide React](https://lucide.dev/) & [Tabler Icons](https://tabler-icons.io/).
- **Charts**: [ApexCharts](https://apexcharts.com/).

## 📁 Project Structure

```text
src/
├── app/               # Next.js App Router (Dashboard, Accounts, Settings)
├── components/        # UI Components (Finance specialized & shadcn/ui)
├── lib/               # Shared utilities (dateUtils, utils)
├── services/          # Data services (Seed data, API logic)
├── store/             # Zustand Store (Atomic actions & derived selectors)
└── types/             # TypeScript interfaces and types
```

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ 
- npm / pnpm / yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Vjfr26/FinanzasAPP.git
   cd FinanzasAPP
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🧠 State Architecture

FinanzasAPP uses a **Selector-based state architecture**. Instead of storing derived values like balances or generated transactions in the store, they are calculated in real-time via high-performance selectors (`selectAllTransactionsInRange`, `selectAccountBalance`). This ensures:
- **Zero Redundancy**: No out-of-sync state.
- **Persistence**: Only the "source of truth" (manual entries and rules) is persisted to `localStorage`.
- **Performance**: Selectors use filtered iterations to maintain speed even with hundreds of rules.

## 📄 License

This project is private and intended for personal/business financial management.
