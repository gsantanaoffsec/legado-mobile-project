import { readFileSync } from 'node:fs';
import { deepEqual, equal, match, ok } from 'node:assert/strict';
import { test } from 'node:test';

const readJson = (path) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('o monorepo contém apenas os workspaces da Fase 1', () => {
  const root = readJson('package.json');
  equal(root.private, true);
  deepEqual(root.workspaces, [
    'apps/mobile',
    'packages/core',
    'packages/shared',
  ]);
  for (const path of root.workspaces)
    equal(readJson(`${path}/package.json`).private, true);
});

test('dependências diretas usam versões exatas', () => {
  for (const path of ['.', ...readJson('package.json').workspaces]) {
    const { dependencies, devDependencies } = readJson(`${path}/package.json`);
    for (const [name, version] of Object.entries({
      ...dependencies,
      ...devDependencies,
    })) {
      match(version, /^\d+\.\d+\.\d+$/, `${name} deve usar uma versão exata`);
    }
  }
});

test('TypeScript é estrito em todos os workspaces', () => {
  equal(readJson('tsconfig.base.json').compilerOptions.strict, true);
  for (const path of readJson('package.json').workspaces) {
    const { extends: parent, compilerOptions } = readJson(
      `${path}/tsconfig.json`,
    );
    const inherited = Array.isArray(parent) ? parent : [parent];
    equal(inherited.at(-1), '../../tsconfig.base.json');
    ok(
      compilerOptions?.strict !== false,
      `${path} não deve desabilitar o modo estrito`,
    );
  }
});

test('o cliente Android usa Expo Dev Client e desabilita backup', () => {
  const { expo } = readJson('apps/mobile/app.json');
  deepEqual(expo.platforms, ['android']);
  equal(expo.android.allowBackup, false);
  ok(expo.plugins.includes('expo-dev-client'));
});

test('a política não bloqueia o Metro no debug e remove INTERNET do release', () => {
  const { expo } = readJson('apps/mobile/app.json');
  ok(!expo.android.blockedPermissions?.includes('android.permission.INTERNET'));
  ok(expo.plugins.includes('./plugins/with-offline-release.cjs'));
  const release = readFileSync(
    new URL('../apps/mobile/plugins/release-manifest.xml', import.meta.url),
    'utf8',
  );
  match(
    release,
    /<uses-permission\s+android:name="android\.permission\.INTERNET"\s+tools:node="remove"\s*\/>/,
  );
});
