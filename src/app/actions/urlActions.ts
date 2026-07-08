'use server';

export async function getBaseUrl() {
  const ngrokUrl = process.env.NGROK_URL;
  return ngrokUrl || 'http://localhost:3000';
}
