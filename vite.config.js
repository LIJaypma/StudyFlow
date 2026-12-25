export default {
  server: {
    host: '127.0.0.1',
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/server/**',
        '**/*.sqlite*',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3100',
      },
    },
  },
}
