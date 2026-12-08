import { spawnSync } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const steps = [
  { label: 'JavaScript syntax', command: npm, args: ['run', 'check:syntax'] },
  { label: 'Automated tests', command: npm, args: ['test'] },
  { label: 'Runtime doctor', command: npm, args: ['run', 'doctor'] },
  { label: 'Docker Compose configuration', command: 'docker', args: ['compose', 'config', '--quiet'] },
  { label: 'Deployment image build', command: 'docker', args: ['compose', 'build', 'ericore'] },
];

for (const step of steps) {
  console.log(`\n== ${step.label} ==`);
  const result = spawnSync(step.command, step.args, { stdio: 'inherit', shell: process.platform === 'win32' && step.command.endsWith('.cmd') });
  if (result.error) {
    const detail = result.error.code === 'ENOENT'
      ? 'Docker Engine and the Compose plugin must be installed and available on PATH.'
      : (result.error.code || result.error.message);
    console.error(`${step.label} could not run: ${detail}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    console.error(`${step.label} failed with exit code ${result.status}`);
    process.exit(result.status || 1);
  }
  console.log(`${step.label}: passed`);
}

console.log('\nDeployment preflight passed. This does not certify public production readiness or enable live submissions.');
