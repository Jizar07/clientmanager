const { spawn } = require('child_process');
const path = require('path');

const clientDir = path.join(__dirname, 'client');

const child = spawn('npm', ['start'], {
  cwd: clientDir,
  stdio: 'inherit',
  shell: true,
  windowsHide: true,
  env: {
    ...process.env,
    PORT: '3300',
    BROWSER: 'none'
  }
});

child.on('error', (error) => {
  console.error('Failed to start client:', error);
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code);
});
