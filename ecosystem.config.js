module.exports = {
  apps: [
    {
      name: 'clientmanager-client',
      script: './start-client.js',
      watch: false,
      autorestart: false,
      windowsHide: true,
      env: {
        NODE_ENV: 'development',
        PORT: 3300,
        BROWSER: 'none'
      }
    },
    {
      name: 'clientmanager-server',
      cwd: './server',
      script: './node_modules/.bin/nodemon',
      args: 'server.js',
      watch: false,
      autorestart: true,
      windowsHide: true,
      env: {
        NODE_ENV: 'development',
        PORT: 5500
      }
    }
  ]
};
