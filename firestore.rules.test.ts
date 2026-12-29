import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8'),
);
const rulesPath = fs.existsSync(path.resolve('firestore.rules'))
  ? path.resolve('firestore.rules')
  : path.resolve('DRAFT_firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('rules file uses rules_version 2 and default deny safety net', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has a match block in rules', () => {
  const expectedCollections = [
    'preferences',
    'calendarEvents',
    'tasks',
    'habits',
    'workouts',
    'healthSnapshots',
    'meals',
    'ideas',
    'courses',
    'assignments',
    'notes',
  ];
  assert.equal(Object.keys(blueprint.firestore).length, expectedCollections.length);
  for (const col of expectedCollections) {
    assert.match(
      rulesText,
      new RegExp(`match\\s+/${col}/\\{[a-zA-Z]+\\}`),
      `Missing match block for collection ${col}`,
    );
  }
});

test('Dirty Dozen security invariants are encoded in rules', () => {
  // #1/#2: Owner check + resource.data.ownerId check on list (no blanket list), plus safe null guard on owner get
  assert.doesNotMatch(rulesText, /allow list:\s*if isSignedIn\(\);/);
  assert.match(rulesText, /allow list:\s*if isOwner\(userId\) && resource\.data\.ownerId == request\.auth\.uid;/);
  assert.match(rulesText, /allow get:\s*if isOwner\(userId\) && isValidId\(prefId\) && \(resource == null \|\| resource\.data\.ownerId == request\.auth\.uid\);/);

  // #3/#4: Verified email enforced on writes
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);

  // #5: Shadow field rejection via hasOnly
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);

  // #6: Path variable ID poisoning guard
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);

  // #8: Temporal integrity
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);

  // #9: Immutability of ownerId and createdAt
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);

  // #10: Referential integrity for assignments -> courses
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\/courses\/\$\(incoming\(\)\.courseId\)\)/);

  // #11: Terminal state lock on submitted assignments
  assert.match(rulesText, /existing\(\)\.status != 'submitted'/);

  // #12: Array size and element guards
  assert.match(rulesText, /data\.swatches is list && data\.swatches\.size\(\) <= 10/);
  assert.match(rulesText, /data\.completedDates is list && data\.completedDates\.size\(\) <= 400/);
});
