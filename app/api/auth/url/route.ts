import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const provider = searchParams.get('provider'); // 'google' or 'instagram'

  let authUrl = '';
  const redirectUri = `${process.env.APP_URL}/api/auth/callback?provider=${provider}`;

  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: process.env.OAUTH_CLIENT_ID!,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
      access_type: 'offline',
      prompt: 'consent',
    });
    authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  } else if (provider === 'instagram') {
    const params = new URLSearchParams({
      client_id: process.env.INSTAGRAM_CLIENT_ID!,
      redirect_uri: redirectUri,
      scope: 'instagram_basic,instagram_content_publish,ads_management,business_management',
      response_type: 'code',
    });
    authUrl = `https://www.facebook.com/v18.0/dialog/oauth?${params}`;
  }

  return NextResponse.json({ url: authUrl });
}
