import { runVerificationBenchmark, keldMarginEnvironment, BENCHMARK_EPOCHS } from '../src/lib/verification-benchmark';
const args = process.argv.slice(2);
const option = (name: string, fallback: string) => args.find(a => a.startsWith(`${name}=`))?.slice(name.length + 1) ?? fallback;
const count = Number(option('--seeds', '100'));
const epochs = option('--epochs', BENCHMARK_EPOCHS.join(',')).split(',').map(Number);
if (!Number.isSafeInteger(count) || count < 1 || count > 1000) throw new Error('Seeds must be an integer from 1 to 1000');
const rows = [];
for (let i = 0; i < count; i++) {
  const run = runVerificationBenchmark(`historicity-v1:${i}`, epochs);
  rows.push(...run.profiles.map(p => ({ seed: run.seed, ...p })));
}
const keld = runVerificationBenchmark('keld-margin-reference-v1', [60, 260, 400], keldMarginEnvironment);
const totals: Record<string, number> = {};
for (const row of rows) totals[`${row.year}:${row.regime}`] = (totals[`${row.year}:${row.regime}`] ?? 0) + 1;
console.log(JSON.stringify({ calibrationVersion: 1,
  scope: 'Synthetic verification laboratory; not live demographic worlds, biological evolution or proof of historical plausibility.',
  seeds: count, epochs, totals, rows, keldMargin: { label: 'Declared fictional stimulus reference', profiles: keld.profiles, episodeKinds: keld.state.episodes.reduce<Record<string, number>>((out, e) => ({ ...out, [e.kind]: (out[e.kind] ?? 0) + 1 }), {}) } }, null, 2));