import { RecurrenceFrequency, WeekendAdjustment, Season } from '@/types/finance';

/**
 * Adjusts a date if it falls on a weekend based on the specified rule.
 */
export const adjustDateForWeekend = (date: Date, adjustment: WeekendAdjustment): Date => {
    const day = date.getDay(); // 0 = Sunday, 6 = Saturday
    const adjusted = new Date(date);

    if (day === 0) { // Sunday
        if (adjustment === 'NEXT_MONDAY') adjusted.setDate(date.getDate() + 1);
        if (adjustment === 'PREVIOUS_FRIDAY') adjusted.setDate(date.getDate() - 2);
    } else if (day === 6) { // Saturday
        if (adjustment === 'NEXT_MONDAY') adjusted.setDate(date.getDate() + 2);
        if (adjustment === 'PREVIOUS_FRIDAY') adjusted.setDate(date.getDate() - 1);
    }

    return adjusted;
};

/**
 * Checks if a given date is within any active season.
 */
export const isDateInActiveSeason = (date: Date, seasons: Season[]): boolean => {
    const activeSeasons = seasons.filter(s => s.active);
    if (activeSeasons.length === 0) return false;

    return activeSeasons.some(season => {
        const start = new Date(season.startDate);
        const end = new Date(season.endDate);
        // Normalize to midnight for comparison
        const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
        return d >= s && d <= e;
    });
};

/**
 * Calculates the next occurrence date based on frequency and interval.
 */
export const addInterval = (date: Date, frequency: RecurrenceFrequency, interval: number, dayOfMonth?: number): Date => {
    const next = new Date(date);
    switch (frequency) {
        case 'DAILY':
            next.setDate(next.getDate() + interval);
            break;
        case 'WEEKLY':
            next.setDate(next.getDate() + (interval * 7));
            break;
        case 'MONTHLY':
            next.setMonth(next.getMonth() + interval);
            if (dayOfMonth) {
                // Ensure we don't skip a month if dayOfMonth is 31 and next month has 30 days
                const lastDayOfNextMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
                next.setDate(Math.min(dayOfMonth, lastDayOfNextMonth));
            }
            break;
        case 'YEARLY':
            next.setFullYear(next.getFullYear() + interval);
            break;
    }
    return next;
};
