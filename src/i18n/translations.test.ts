import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRelativeDue } from '../utils/plannerMath';
import {
  formatTimeForLocale,
  getLocaleTag,
  normalizeAppLanguage,
  TRANSLATIONS,
} from './translations';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

test('pt-BR and en translation dictionaries have identical key structure and non-empty strings', () => {
  const ptKeys = collectKeys(TRANSLATIONS['pt-BR'] as unknown as Record<string, unknown>);
  const enKeys = collectKeys(TRANSLATIONS.en as unknown as Record<string, unknown>);

  assert.deepEqual(ptKeys, enKeys);
  assert.ok(ptKeys.length > 150, 'Expected comprehensive translation coverage');

  // Spot check key Brazilian Portuguese translations differ from English where expected
  assert.equal(TRANSLATIONS['pt-BR'].nav.dashboard, 'Painel');
  assert.equal(TRANSLATIONS['pt-BR'].nav.college, 'Faculdade');
  assert.equal(TRANSLATIONS['pt-BR'].enums.mealType.Breakfast, 'Café da manhã');
  assert.equal(TRANSLATIONS['pt-BR'].enums.assignmentStatus.ready_to_send, 'Pronto para enviar');
  assert.equal(TRANSLATIONS['pt-BR'].fitness.aiQuickPrompts.length, 5);
  assert.equal(TRANSLATIONS.en.fitness.aiQuickPrompts.length, 5);
});

test('locale helpers and formatRelativeDue return proper pt-BR and en labels', () => {
  assert.equal(normalizeAppLanguage('en'), 'en');
  assert.equal(normalizeAppLanguage('pt-BR'), 'pt-BR');
  assert.equal(normalizeAppLanguage(undefined), 'pt-BR');
  assert.equal(getLocaleTag('pt-BR'), 'pt-BR');
  assert.equal(getLocaleTag('en'), 'en-US');

  assert.equal(formatRelativeDue('', '2026-12-26', 'pt-BR').label, 'Sem prazo');
  assert.equal(formatRelativeDue('2026-12-26', '2026-12-26', 'pt-BR').label, 'Vence hoje');
  assert.equal(formatRelativeDue('2026-12-27', '2026-12-26', 'pt-BR').label, 'Vence amanhã');
  assert.equal(formatRelativeDue('2026-12-25', '2026-12-26', 'pt-BR').label, '1 dia em atraso');
  assert.equal(formatRelativeDue('2026-12-23', '2026-12-26', 'pt-BR').label, '3 dias em atraso');
  assert.equal(formatRelativeDue('2026-12-29', '2026-12-26', 'pt-BR').label, 'Em 3 dias');

  // 24h time format for pt-BR
  const d = new Date(2026, 11, 26, 14, 30);
  const ptTime = formatTimeForLocale(d, 'pt-BR');
  assert.match(ptTime, /14:30/);
});
