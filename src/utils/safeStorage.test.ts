import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageWriteError, writeJson } from './safeStorage';

function limitedStorage(maxChars: number) {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > maxChars) throw new DOMException('full', 'QuotaExceededError');
      map.set(k, v);
    },
  };
}

test('stores the value as JSON when there is room', () => {
  const storage = limitedStorage(100);
  writeJson(storage, 'k', { a: 1 });
  assert.equal(storage.getItem('k'), '{"a":1}');
});

test('reports a full device instead of pretending the data was saved', () => {
  const storage = limitedStorage(20);
  writeJson(storage, 'k', { a: 1 });
  assert.throws(() => writeJson(storage, 'k', { a: 'x'.repeat(50) }), StorageWriteError);
  assert.equal(storage.getItem('k'), '{"a":1}');
});
