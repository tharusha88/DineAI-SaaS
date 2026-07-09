'use server';

import { headers } from 'next/headers';

export async function getBaseUrl() {
  // If a production URL or Vercel URL is defined in env, use that to override localhost QR generation
  const productionUrl = process.env.PRODUCTION_URL || process.env.NEXT_PUBLIC_VERCEL_URL;
  if (productionUrl) {
    return productionUrl.startsWith('http') ? productionUrl : `https://${productionUrl}`;
  }

  const headersList = await headers();
  const host = headersList.get('host') || 'localhost:3000';
  const protocol = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https';
  return `${protocol}://${host}`;
}
