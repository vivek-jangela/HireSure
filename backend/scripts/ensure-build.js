// Runs before `npm start`: builds the React frontend once if frontend/dist is missing.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const fe = path.join(__dirname, '..', '..', 'frontend');
if (!fs.existsSync(path.join(fe, 'dist', 'index.html'))) {
  console.log('frontend/dist not found - building the React frontend (one time)...');
  if (!fs.existsSync(path.join(fe, 'node_modules'))) execSync('npm install', { stdio: 'inherit', cwd: fe });
  execSync('npm run build', { stdio: 'inherit', cwd: fe });
}
