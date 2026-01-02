import { build } from 'esbuild';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');

await build({
  entryPoints: [join(rootDir, 'dist/main/preload.js')],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: join(rootDir, 'dist/main/preload.bundle.js'),
  external: ['electron'],
  format: 'cjs',
});

console.log('✓ Preload script bundled successfully');
