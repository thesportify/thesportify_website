/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ik.imagekit.io",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "viversed.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "viversed.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.imgur.com",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/media/:path*",
        destination: "/recap-2026/media/:path*",
      },
      {
        source: "/Station%20background%20music/:path*",
        destination: "/recap-2026/Station%20background%20music/:path*",
      },
      {
        source: "/sportify-official-logo.png",
        destination: "/recap-2026/sportify-official-logo.png",
      },
      {
        source: "/:month(jan|fab|march|apr|may|june|july|aug|sep|oct|nov|dec)/:path*",
        destination: "/recap-2026/:month/:path*",
      },
    ];
  },
};

export default nextConfig;
