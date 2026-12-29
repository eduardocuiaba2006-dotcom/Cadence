import test from 'node:test';
import assert from 'node:assert/strict';
import { deliverFile, type FileExportDeps } from './fileExport';

const FILE = { content: '<xml/>', filename: 'treino.tcx', mimeType: 'application/xml', title: 'Treino' };

function deps(overrides: Partial<FileExportDeps>): { deps: FileExportDeps; log: string[] } {
  const log: string[] = [];
  return {
    log,
    deps: {
      isNative: () => true,
      writeTempFile: async (name, content) => {
        log.push(`write ${name} ${content}`);
        return `file:///cache/${name}`;
      },
      shareFile: async (uri) => void log.push(`share ${uri}`),
      download: (file) => void log.push(`download ${file.filename}`),
      ...overrides,
    },
  };
}

test('inside the APK the file is written and opened in the Android share sheet', async () => {
  const d = deps({});
  assert.equal(await deliverFile(FILE, d.deps), 'shared');
  assert.deepEqual(d.log, ['write treino.tcx <xml/>', 'share file:///cache/treino.tcx']);
});

test('closing the share sheet is reported as cancelled, not as exported', async () => {
  const d = deps({
    shareFile: async () => {
      throw new Error('Share canceled');
    },
  });
  assert.equal(await deliverFile(FILE, d.deps), 'cancelled');
});

test('a real failure in the APK is raised to the caller', async () => {
  const d = deps({
    writeTempFile: async () => {
      throw new Error('disk full');
    },
  });
  await assert.rejects(deliverFile(FILE, d.deps), /disk full/);
});

test('on the web the file is downloaded', async () => {
  const d = deps({ isNative: () => false });
  assert.equal(await deliverFile(FILE, d.deps), 'downloaded');
  assert.deepEqual(d.log, ['download treino.tcx']);
});
