const { app } = require('electron');
const path = require('node:path');

// Set paths before importing the main process. Some paths are resolved at module load.
const directory = process.env.E2E_DIRECTORY;
app.setPath('appData', directory);
app.setAppPath(path.resolve(__dirname, '..'));
require(path.join(directory, 'build/main.cjs'));
