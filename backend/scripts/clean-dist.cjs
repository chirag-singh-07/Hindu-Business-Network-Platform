const fs = require('node:fs');
const path = require('node:path');

const outputDirectory = path.resolve(__dirname, '..', 'dist');
const backendDirectory = path.resolve(__dirname, '..');

if (!outputDirectory.startsWith(`${backendDirectory}${path.sep}`)) {
  throw new Error('Refusing to clean a build directory outside the backend workspace.');
}

fs.rmSync(outputDirectory, { recursive: true, force: true });
