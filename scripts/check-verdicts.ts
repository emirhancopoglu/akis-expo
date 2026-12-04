// Prints the rule engine's verdict for every post, day by day, with ÖZGE's suggestion.
// Run: npx tsx scripts/check-verdicts.ts [--story]   (--story hides procedural filler)
import { days, postsForDay } from '../src/data';
import { ozgeSuggest } from '../src/engine/ozge';
import { judge } from '../src/engine/rules';

const storyOnly = process.argv.includes('--story');

for (const { day } of days) {
  console.log(`\nGün ${day}`);
  for (const post of postsForDay(day)) {
    if (storyOnly && post.id.startsWith('f')) continue;
    const v = judge(post, day);
    const o = ozgeSuggest(post, day);
    const lie = o && o.decision !== v.expect ? ' YALAN' : '';
    const tag = v.rule?.tag_label ? `:${v.rule.tag_label}` : '';
    console.log(
      `  ${(v.expect + tag).padEnd(19)} ${(v.rule?.code ?? '-').padEnd(3)} ${(o ? `ÖZGE ${o.decision}` : '').padEnd(13)}${lie.padEnd(6)} ${post.id}${post.reportable ? ' (ihbar)' : ''}`,
    );
  }
}
