const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const releaseDir = join(
        config.modRequest.platformProjectRoot,
        'app',
        'src',
        'release',
      );
      const target = join(releaseDir, 'AndroidManifest.xml');
      const manifest = readFileSync(
        join(__dirname, 'release-manifest.xml'),
        'utf8',
      );
      mkdirSync(releaseDir, { recursive: true });
      try {
        writeFileSync(target, manifest, { flag: 'wx' });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        if (readFileSync(target, 'utf8') !== manifest) {
          throw new Error(
            'O manifesto de release diverge da política offline do Legado.',
            {
              cause: error,
            },
          );
        }
      }
      return config;
    },
  ]);
