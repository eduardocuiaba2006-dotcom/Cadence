import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSampleHealthConnectExport,
  parseHealthConnectExport,
} from './healthConnectParser';

test('parses Android Health Connect JSON export cleanly', () => {
  const sample = buildSampleHealthConnectExport('2026-12-26');
  const parsed = parseHealthConnectExport('health_connect_export.json', sample, '2026-12-26');

  assert.equal(parsed.format, 'health_connect_json');
  assert.equal(parsed.workouts.length, 1);
  assert.equal(parsed.workouts[0].title, 'Upper Body Strength');
  assert.equal(parsed.workouts[0].durationMin, 55);
  assert.equal(parsed.workouts[0].exercises.length, 3);
  assert.equal(parsed.dailyMetrics.length, 1);
  assert.equal(parsed.dailyMetrics[0].steps, 8420);
  assert.equal(parsed.dailyMetrics[0].sleepHours, 7.6);
  assert.equal(parsed.dailyMetrics[0].restingHr, 58);
});

test('parses CSV workout and steps log cleanly', () => {
  const csv = [
    'date,workout,durationMin,calories,steps,sleepHours,restingHr',
    '2026-12-26,Leg Day,62,480,10450,8.1,56',
  ].join('\n');

  const parsed = parseHealthConnectExport('activity.csv', csv, '2026-12-26');
  assert.equal(parsed.format, 'csv');
  assert.equal(parsed.workouts.length, 1);
  assert.equal(parsed.workouts[0].title, 'Leg Day');
  assert.equal(parsed.dailyMetrics[0].steps, 10450);
});

test('parses TCX XML workout activity cleanly', () => {
  const tcx = `
    <TrainingCenterDatabase>
      <Activities>
        <Activity Sport="Running">
          <Id>2026-12-26T06:00:00Z</Id>
          <Lap>
            <TotalTimeSeconds>1800</TotalTimeSeconds>
            <Calories>320</Calories>
          </Lap>
        </Activity>
      </Activities>
    </TrainingCenterDatabase>
  `;
  const parsed = parseHealthConnectExport('run.tcx', tcx, '2026-12-26');
  assert.equal(parsed.format, 'tcx');
  assert.equal(parsed.workouts.length, 1);
  assert.equal(parsed.workouts[0].title, 'Running Session');
  assert.equal(parsed.workouts[0].durationMin, 30);
  assert.equal(parsed.workouts[0].caloriesBurned, 320);
});

test('throws clear error on empty or malformed JSON files', () => {
  assert.throws(() => parseHealthConnectExport('empty.json', '   '), /empty/i);
  assert.throws(() => parseHealthConnectExport('bad.json', '{not json'), /invalid json/i);
});
