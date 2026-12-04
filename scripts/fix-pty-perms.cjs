// node-pty's npm package ships its macOS `spawn-helper` binaries without the execute bit. node-pty runs that
// helper through posix_spawnp to start every shell, so without +x each tab fails with "posix_spawnp failed".
// This restores the bit:
//   - after `npm install` (package.json "postinstall"), for `npm run dev`;
//   - after electron-builder packs the app ("afterPack" in electron-builder.yml), so installers are fixed even
//     when install scripts were skipped (`npm ci --ignore-scripts`).
const fs = require('node:fs')
const path = require('node:path')

function fixUnder(root) {
  const prebuilds = path.join(root, 'node-pty', 'prebuilds')
  const fixed = []
  if (!fs.existsSync(prebuilds)) return fixed
  for (const dir of fs.readdirSync(prebuilds)) {
    const helper = path.join(prebuilds, dir, 'spawn-helper')
    if (fs.existsSync(helper)) {
      fs.chmodSync(helper, 0o755)
      fixed.push(helper)
    }
  }
  // Locally compiled builds (node-gyp) put the helper here instead.
  const built = path.join(root, 'node-pty', 'build', 'Release', 'spawn-helper')
  if (fs.existsSync(built)) {
    fs.chmodSync(built, 0o755)
    fixed.push(built)
  }
  return fixed
}

// electron-builder afterPack hook.
module.exports = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin' && context.electronPlatformName !== 'mas') return
  const app = fs.readdirSync(context.appOutDir).find((f) => f.endsWith('.app'))
  if (!app) return
  const unpacked = path.join(context.appOutDir, app, 'Contents', 'Resources', 'app.asar.unpacked', 'node_modules')
  const fixed = fixUnder(unpacked)
  if (fixed.length === 0) throw new Error(`afterPack: no node-pty spawn-helper found under ${unpacked}`)
}

// postinstall.
if (require.main === module) {
  fixUnder(path.join(__dirname, '..', 'node_modules'))
}
