const { spawn } = require('node:child_process');
const path = require('node:path');
const children = [
  spawn(process.execPath, [path.join(__dirname, '../server/api.cjs')], { stdio: 'inherit' }),
  spawn(
    process.execPath,
    [
      path.join(__dirname, '../node_modules/@angular/cli/bin/ng.js'),
      'serve',
      '--host',
      '127.0.0.1',
      '--port',
      '4300',
      '--proxy-config',
      'proxy.conf.json',
    ],
    { stdio: 'inherit' },
  ),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const child of children) {
  child.on('error', (error) => {
    console.error(error);
    stop(1);
  });
  child.on('exit', (code) => stop(code || 0));
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
