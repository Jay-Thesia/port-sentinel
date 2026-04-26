/** @type {import('electron-builder').Configuration} */
export default {
  appId: 'com.portsentinel.app',
  productName: 'PortSentinel',
  copyright: 'Copyright © PortSentinel',
  directories: {
    output: 'release',
    buildResources: 'build',
  },
  asar: true,
  compression: 'maximum',
  extraMetadata: {
    main: 'electron/main.js',
  },
  mac: {
    category: 'public.app-category.developer-tools',
    target: [{ target: 'dmg', arch: ['x64', 'arm64'] }],
  },
  win: {
    target: [{ target: 'nsis', arch: ['x64'] }],
  },
  linux: {
    target: [{ target: 'AppImage', arch: ['x64'] }],
    category: 'Development',
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
  },
  files: [
    '**/*',
    '!**/*.map',
    '!src/**/*',
    '!release/**/*',
    '!node_modules/electron/**/*',
    '!vite.config.mjs',
    '!index.html',
    '!electron-builder.config.js',
  ],
};
