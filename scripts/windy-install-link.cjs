const fs = require('node:fs');

const [version, mode] = process.argv.slice(2);
const versionPattern = /^\d+\.\d+\.\d+$/;
if (!versionPattern.test(version ?? '') || (mode !== undefined && mode !== '--write')) {
    throw new Error('Usage: node scripts/windy-install-link.cjs <version> [--write]');
}

const readme = fs.readFileSync('README.md', 'utf8');
const installLinkPattern = /\[WindyUAV (\d+\.\d+\.\d+) plugin URL\]\((https:\/\/windy-plugins\.com\/\d+\/windy-plugin-uav-forecast\/)\1\/plugin\.min\.js\)/g;
const links = [...readme.matchAll(installLinkPattern)];
if (links.length !== 1) {
    throw new Error('Expected exactly one WindyUAV install link in README.md.');
}

const [previousLink, previousVersion, baseUrl] = links[0];
const previousParts = previousVersion.split('.').map(Number);
const firstDifference = version.split('.').map((part, index) => Number(part) - previousParts[index])
    .find(difference => difference !== 0);
const newer = (firstDifference ?? 0) > 0;
const url = `${baseUrl}${version}/plugin.min.js`;
const previousUrl = `${baseUrl}${previousVersion}/plugin.min.js`;

if (mode === '--write' && newer) {
    fs.writeFileSync('README.md', readme.replace(previousLink, `[WindyUAV ${version} plugin URL](${url})`));
}

process.stdout.write(JSON.stringify({ newer, url, previousUrl }) + '\n');
