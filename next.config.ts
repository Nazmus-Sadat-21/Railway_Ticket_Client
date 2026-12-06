import type { NextConfig } from "next"

/** The API server's origin, e.g. http://localhost:5001 (a trailing /api is tolerated). */
const apiOrigin = (process.env.NEXT_PUBLIC_SERVER_API ?? "")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "")

const nextConfig: NextConfig = {
  images: {
    // Profile pictures are hosted on ImgBB.
    remotePatterns: [new URL("https://i.ibb.co/**")],
  },
  async rewrites() {
    // The browser calls /api/* on this origin, so the API's httpOnly cookie
    // belongs to the frontend domain and proxy.ts can read it.
    if (!apiOrigin) return []
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }]
  },
}

export default nextConfig
