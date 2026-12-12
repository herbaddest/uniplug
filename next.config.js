/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' }],
      },
    ]
  },
  experimental: {
    cpus: 1,
    workerThreads: false,
    useTypeScriptCli: false,
  },
}

module.exports = nextConfig
