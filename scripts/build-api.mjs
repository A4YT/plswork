import { build } from 'esbuild';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

await build({
  stdin: {
    contents: `
      import { createApiApp } from './server/api.ts';
      const app = createApiApp();
      module.exports = app;
    `,
    resolveDir: rootDir,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outfile: path.join(rootDir, 'api', 'index.js'),
  external: ['pg-native'],
  logLevel: 'info',
});
