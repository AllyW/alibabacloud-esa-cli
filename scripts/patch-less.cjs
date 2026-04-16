/**
 * Patch less package to fix binary bundling issue
 * less uses require/import '../../package.json' which fails when bundled with bun
 */
const fs = require('fs');
const path = require('path');

const lessPackageJsonPath = path.join(
  __dirname,
  '../node_modules/less/package.json'
);
const nodeIndexPath = path.join(
  __dirname,
  '../node_modules/less/lib/less-node/index.js'
);
const browserIndexPath = path.join(
  __dirname,
  '../node_modules/less/lib/less-browser/index.js'
);

if (!fs.existsSync(lessPackageJsonPath)) {
  console.log('less package not found, skipping patch');
  process.exit(0);
}

const pkg = require(lessPackageJsonPath);
const version = pkg.version;

console.log(`Patching less package (version ${version}) for binary bundling...`);

// Patch less-node/index.js (uses require with destructuring)
if (fs.existsSync(nodeIndexPath)) {
  let content = fs.readFileSync(nodeIndexPath, 'utf8');
  const originalContent = content;

  // Replace const { version } = require('../../package.json') with hardcoded version
  content = content.replace(
    /const \{ version \} = require\('\.\.\/\.\.\/package\.json'\);/g,
    `const version = '${version}';`
  );

  // Also handle the non-destructuring form
  content = content.replace(
    /require\('\.\.\/\.\.\/package\.json'\)\.version/g,
    `'${version}'`
  );

  // Remove the unused createRequire line (if present in some versions)
  content = content.replace(
    /const require = createRequire\(import\.meta\.url\);?\n?/g,
    ''
  );
  content = content.replace(
    /import \{ createRequire \} from 'module';?\n?/g,
    ''
  );

  if (content !== originalContent) {
    fs.writeFileSync(nodeIndexPath, content);
    console.log('✓ Patched less-node/index.js');
  } else {
    console.log('⚠ less-node/index.js already patched or no changes needed');
  }
}

// Patch less-browser/index.js (uses import)
if (fs.existsSync(browserIndexPath)) {
  let content = fs.readFileSync(browserIndexPath, 'utf8');
  const originalContent = content;

  // Replace import pkg from '../../package.json' with hardcoded version object
  content = content.replace(
    /import pkg from '\.\.\/\.\.\/package\.json';/g,
    `const pkg = { version: '${version}' };`
  );

  if (content !== originalContent) {
    fs.writeFileSync(browserIndexPath, content);
    console.log('✓ Patched less-browser/index.js');
  } else {
    console.log('⚠ less-browser/index.js already patched or no changes needed');
  }
}

console.log('less package patching complete');