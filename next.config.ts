import type { NextConfig } from "next";
import os from "os";

// Dynamically discover all local network interfaces to support HMR on mobile devices
const getLocalIPs = () => {
  const ips = ["localhost:3000", "localhost", "127.0.0.1", "desecrate-flashcard-moaner.ngrok-free.dev"];
  const interfaces = os.networkInterfaces();
  for (const interfaceName in interfaces) {
    const addresses = interfaces[interfaceName];
    if (addresses) {
      for (const addr of addresses) {
        if (addr.family === "IPv4" && !addr.internal) {
          ips.push(addr.address);
          ips.push(`${addr.address}:3000`); // also include port just in case
        }
      }
    }
  }
  return ips;
};

const nextConfig: NextConfig = {
  devIndicators: false as any,
  turbopack: {},
  allowedDevOrigins: getLocalIPs(),
};

export default nextConfig;

