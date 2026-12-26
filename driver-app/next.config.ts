import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // A static site in out/, so Capacitor can wrap it later (README ADR-004).
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // The web app lies one folder up: without this, Next.js takes its files for ours.
  turbopack: { root: __dirname },
  // Don't let `next dev` write its own AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
