/** @type {import('next').NextConfig} */
const DESCRIBED_BY =
  '<https://skills.allsxxing.com/llms.txt>; rel="describedby"; type="text/markdown", ' +
  '<https://skills.allsxxing.com/.well-known/mcp.json>; rel="describedby"; type="application/json"';

const nextConfig = {
  reactStrictMode: true,
  // Agent discovery: every well-known spelling serves the same server card (lib/agent.ts).
  async rewrites() {
    return [
      { source: "/.well-known/mcp.json", destination: "/api/agent/card" },
      { source: "/.well-known/mcp", destination: "/api/agent/card" },
      { source: "/.well-known/mcp/server-card.json", destination: "/api/agent/card" },
      { source: "/llms-full.txt", destination: "/llms.txt" },
    ];
  },
  // The landing page points crawlers and agents at the guide and card without them parsing HTML.
  async headers() {
    return [{ source: "/", headers: [{ key: "Link", value: DESCRIBED_BY }] }];
  },
};

export default nextConfig;
