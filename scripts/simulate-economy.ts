// Plays days 1..LAST_DAY with a fixed number of mistakes per day and pays
// expenses greedily, to check the money curve. Run: npm run economy
import { days, economy, postsForDay } from '../src/data';
import { applyExpenses, defaultPaid, earnings, expensesForDay, familyStatus, isEvicted } from '../src/engine/economy';
import type { ShiftResult } from '../src/engine/shift';
import { newSave } from '../src/save';

for (const mistakes of [0, 1, 2]) {
  for (const fast of [true, false]) {
    const save = newSave(economy.start_savings);
    let log = `hata/gün=${mistakes} hızlı=${fast ? 'evet' : 'hayır'}:`;
    for (const { day, duration_sec } of days) {
      const records = postsForDay(day).map((p, i) => ({
        postId: p.id, decision: 'approve' as const, expected: 'approve' as const, ruleId: null, correct: i >= mistakes,
      }));
      const result: ShiftResult = {
        day, quota: records.length, records, durationMs: duration_sec * 1000,
        timeLeftMs: fast ? duration_sec * 500 : 0, endReason: 'done',
      };
      const available = Math.max(0, save.savings + earnings(result).total);
      const expenses = expensesForDay(day);
      const paid = defaultPaid(expenses, available);
      const spent = expenses.filter((e) => paid.has(e.id)).reduce((s, e) => s + e.price, 0);
      save.savings = available - spent;
      save.family = applyExpenses(save.family, paid);
      const st = familyStatus(save.family);
      const skipped = expenses.filter((e) => !paid.has(e.id)).map((e) => e.id).join(',') || '-';
      log += `\n  G${day}: kazanç ${earnings(result).total}, atlanan ${skipped}, kalan ${save.savings}, anne ${st.mother.text}${isEvicted(save.family) ? ' TAHLİYE' : ''}`;
    }
    console.log(log);
  }
}
