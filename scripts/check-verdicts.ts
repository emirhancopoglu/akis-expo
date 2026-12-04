// Prints the rule engine's verdict for every post, day by day.
// Run: npx tsx scripts/check-verdicts.ts
import { days, postsForDay } from '../src/data';
import { judge } from '../src/engine/rules';

for (const { day } of days) {
  console.log(`\nGün ${day}`);
  for (const post of postsForDay(day)) {
    const v = judge(post, day);
    console.log(`  ${v.expect.padEnd(7)} ${(v.rule?.code ?? '-').padEnd(3)} ${post.id}`);
  }
}
