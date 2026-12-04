import { economy, nightMessages } from '../data';
import type { FamilyState, GameSave, HiddenStats } from '../save';
import type { ShiftResult } from './shift';
import type { Effect, Expense, NightMessage } from './types';

export type EarningLine = { id: 'salary' | 'speed' | 'penalty' | 'report'; label: string; amount: number };

/** GDD day-end: salary, speed bonus, warning penalties, report bonus. */
export function earnings(result: ShiftResult): { lines: EarningLine[]; total: number } {
  const processed = result.records.length;
  const warnings = result.records.filter((r) => !r.correct).length;
  const fast =
    result.endReason === 'done' &&
    result.timeLeftMs / result.durationMs >= economy.speed_bonus_min_time_left;

  const lines: EarningLine[] = [
    {
      id: 'salary',
      label: `Maaş (${processed}/${result.quota} gönderi)`,
      amount: Math.round((economy.daily_wage * processed) / Math.max(1, result.quota)),
    },
    { id: 'speed', label: 'Hız bonusu', amount: fast ? economy.speed_bonus : 0 },
    { id: 'penalty', label: `Hata cezası (${warnings} uyarı)`, amount: -warnings * economy.warning_penalty },
    // Reporting unlocks on day 8; the line stays so the player knows it exists.
    { id: 'report', label: 'İhbar primi', amount: 0 },
  ];
  return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0) };
}

export function expensePrice(expense: Expense, day: number): number {
  const change = [...(expense.changes ?? [])]
    .filter((c) => c.from_day <= day)
    .sort((a, b) => b.from_day - a.from_day)[0];
  return change ? change.amount : expense.amount;
}

export type PricedExpense = Expense & { price: number };

export function expensesForDay(day: number): PricedExpense[] {
  return economy.expenses.map((e) => ({ ...e, price: expensePrice(e, day) }));
}

/** Pre-ticks expenses in list order while the money lasts. */
export function defaultPaid(expenses: PricedExpense[], available: number): Set<string> {
  const paid = new Set<string>();
  let left = available;
  for (const e of expenses) {
    if (e.price <= left) {
      paid.add(e.id);
      left -= e.price;
    }
  }
  return paid;
}

/** What paying or skipping each expense does to the household. */
export function applyExpenses(family: FamilyState, paid: Set<string>): FamilyState {
  const medicine = paid.has('ilac');
  const heated = paid.has('isinma');
  let health = family.motherHealth;
  if (!medicine) health -= 1;
  if (!heated) health -= 1;
  if (medicine && heated) health += 1;

  return {
    motherHealth: Math.max(0, Math.min(3, health)),
    rentDebtDays: paid.has('kira') ? 0 : family.rentDebtDays + 1,
    hungry: !paid.has('yemek'),
    cold: !heated,
    schoolMissed: !paid.has('okul'),
  };
}

export function isEvicted(family: FamilyState): boolean {
  return family.rentDebtDays >= economy.evict_after_unpaid_rent_days;
}

export type Status = { text: string; tone: 'good' | 'warn' | 'bad' };

const motherText = ['Ağır hasta', 'Hasta', 'Yorgun', 'İyi'];

export function familyStatus(family: FamilyState): { mother: Status; ela: Status; home: Status } {
  const h = family.motherHealth;
  return {
    mother: { text: motherText[h], tone: h >= 3 ? 'good' : h === 2 ? 'warn' : 'bad' },
    ela: family.hungry
      ? { text: 'Aç', tone: 'bad' }
      : family.schoolMissed
        ? { text: 'Endişeli', tone: 'warn' }
        : { text: 'İyi', tone: 'good' },
    home: family.rentDebtDays > 0
      ? { text: `Kira borcu (${family.rentDebtDays})`, tone: 'bad' }
      : family.cold
        ? { text: 'Soğuk', tone: 'warn' }
        : { text: 'Sıcak', tone: 'good' },
  };
}

export function addEffect(stats: HiddenStats, flags: string[], effect: Effect | undefined) {
  if (!effect) return;
  stats.sadakat += effect.sadakat ?? 0;
  stats.vicdan += effect.vicdan ?? 0;
  stats.para += effect.para ?? 0;
  stats.yanki += effect.yanki ?? 0;
  if (effect.flags) flags.push(...effect.flags);
}

/** Night messages for a day, filtered by the flags the player has earned. */
export function nightFor(day: number, flags: string[]): NightMessage[] {
  return nightMessages.filter(
    (m) =>
      m.day === day &&
      (!m.if_flag || flags.includes(m.if_flag)) &&
      (!m.if_not_flag || !flags.includes(m.if_not_flag)),
  );
}

export type DayClose = {
  savings: number;
  family: FamilyState;
  stats: HiddenStats;
  flags: string[];
  warnings: number;
};

/** Settles the day's money and household before the night. */
export function closeDay(save: GameSave, result: ShiftResult, paid: Set<string>, decisionEffects: { stats: HiddenStats; flags: string[] }): DayClose {
  const { total } = earnings(result);
  const available = Math.max(0, save.savings + total);
  const spent = expensesForDay(result.day)
    .filter((e) => paid.has(e.id))
    .reduce((sum, e) => sum + e.price, 0);
  const stats = { ...save.stats };
  stats.sadakat += decisionEffects.stats.sadakat;
  stats.vicdan += decisionEffects.stats.vicdan;
  stats.yanki += decisionEffects.stats.yanki;
  const savings = available - spent;
  stats.para = savings;
  return {
    savings,
    family: applyExpenses(save.family, paid),
    stats,
    flags: [...new Set([...save.flags, ...decisionEffects.flags])],
    warnings: result.records.filter((r) => !r.correct).length,
  };
}
