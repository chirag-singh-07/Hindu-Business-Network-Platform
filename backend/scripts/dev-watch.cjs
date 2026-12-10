const path = require('node:path');
const { spawn } = require('node:child_process');

const backendDirectory = path.resolve(__dirname, '..');
const typescriptEntry = require.resolve('typescript');
const compilerEntry = path.join(path.dirname(typescriptEntry), 'tsc.js');
const compiler = spawn(
  process.execPath,
  [
    compilerEntry,
    '--watch',
    '--preserveWatchOutput',
    '--project',
    path.join(backendDirectory, 'tsconfig.build.json'),
    '--pretty',
    'false',
  ],
  {
    cwd: backendDirectory,
    env: process.env,
    stdio: ['inherit', 'pipe', 'pipe'],
    windowsHide: true,
  },
);

const inspect = process.argv.includes('--inspect');
let serverProcess = null;
let serverReady = false;
let shuttingDown = false;
let generation = 0;
let restartQueue = Promise.resolve();
let stdoutBuffer = '';
let stderrBuffer = '';

function stopServer() {
  const child = serverProcess;
  serverProcess = null;
  if (!child || child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    let killTimer;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (killTimer) clearTimeout(killTimer);
      resolve();
    };

    child.once('exit', finish);
    try {
      if (!child.kill()) finish();
    } catch {
      finish();
    }

    killTimer = setTimeout(() => {
      if (child.exitCode === null && child.signalCode === null) {
        try {
          child.kill();
        } catch {
          // The app may have exited between the state check and kill request.
        }
      }
      finish();
    }, 5000);
    killTimer.unref();
  });
}

function stopForCompilation() {
  serverReady = false;
  generation += 1;
  restartQueue = restartQueue.then(stopServer).catch((error) => {
    console.error('[dev] Could not stop the previous API process:', error);
  });
}

function startAfterCompilation() {
  serverReady = true;
  const requestedGeneration = ++generation;
  restartQueue = restartQueue
    .then(stopServer)
    .then(() => {
      if (
        shuttingDown ||
        !serverReady ||
        requestedGeneration !== generation
      ) {
        return;
      }

      const args = [];
      if (inspect) args.push('--inspect=127.0.0.1:9229');
      args.push(path.join(backendDirectory, 'dist', 'main.js'));

      const child = spawn(process.execPath, args, {
        cwd: backendDirectory,
        env: process.env,
        stdio: 'inherit',
        windowsHide: true,
      });
      serverProcess = child;
      child.on('error', (error) => {
        console.error('[dev] Could not start the API process:', error);
        if (serverProcess === child) serverProcess = null;
      });
      child.on('exit', (code, signal) => {
        if (serverProcess === child) serverProcess = null;
        if (!shuttingDown) {
          console.error(
            `[dev] API process exited (code ${code ?? 'unknown'}, signal ${signal ?? 'none'}); TypeScript watch remains active.`,
          );
        }
      });
    })
    .catch((error) => {
      console.error('[dev] Could not restart the API process:', error);
    });
}

function onCompilerLine(line) {
  if (
    /Starting compilation in watch mode|File change detected\. Starting incremental compilation/.test(
      line,
    )
  ) {
    stopForCompilation();
    return;
  }

  const result = line.match(/Found (\d+) errors?\. Watching for file changes\./);
  if (!result) return;
  if (Number(result[1]) === 0) startAfterCompilation();
  else stopForCompilation();
}

function forwardAndParse(stream, isErrorStream) {
  let buffer = '';
  stream.on('data', (chunk) => {
    const text = chunk.toString();
    (isErrorStream ? process.stderr : process.stdout).write(text);
    buffer += text.replace(/\r/g, '');
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) onCompilerLine(line);
  });
}

forwardAndParse(compiler.stdout, false);
forwardAndParse(compiler.stderr, true);

compiler.on('error', (error) => {
  console.error('[dev] TypeScript watcher failed to start:', error);
  process.exitCode = 1;
});

compiler.on('exit', (code, signal) => {
  if (!shuttingDown) {
    serverReady = false;
    restartQueue = restartQueue.then(stopServer).finally(() => {
      process.exitCode = code ?? 1;
      if (signal) console.error(`[dev] TypeScript watcher stopped (${signal}).`);
    });
  }
});

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  serverReady = false;
  generation += 1;
  try {
    compiler.kill();
  } catch {
    // The compiler may already have exited.
  }
  restartQueue = restartQueue.then(stopServer).finally(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
