const fs = require('node:fs');

fs.copyFileSync('package.json', 'dist/package.json');
