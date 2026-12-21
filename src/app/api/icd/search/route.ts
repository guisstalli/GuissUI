import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/lib/auth-options';

const TOKEN_URL = 'https://icdaccessmanagement.who.int/connect/token';
const SEARCH_URL = 'https://id.who.int/icd/release/11/2024-01/mms/search';
const ICD_FETCH_TIMEOUT_MS = 8000;
const ICD_MAX_QUERY_LENGTH = 120;

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const clientId = process.env.ICD_CLIENT_ID;
  const clientSecret = process.env.ICD_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('ICD credentials not configured');
  }

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: 'icdapi_access',
    }),
    signal: AbortSignal.timeout(ICD_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Token request failed: ${response.status}`);
  }

  const data: unknown = await response.json();
  if (
    typeof data !== 'object' ||
    data === null ||
    typeof (data as { access_token?: unknown }).access_token !== 'string'
  ) {
    throw new Error('ICD token response missing access_token');
  }
  const { access_token, expires_in } = data as {
    access_token: string;
    expires_in?: number;
  };
  cachedToken = access_token;
  // Expire 60s before actual expiry to avoid edge cases
  tokenExpiresAt = Date.now() + ((expires_in ?? 3600) - 60) * 1000;
  return access_token;
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get('q')?.trim();

  if (!query || query.length < 2) {
    return NextResponse.json({ destinationEntities: [] });
  }

  if (query.length > ICD_MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: 'Requête trop longue (maximum 120 caractères)' },
      { status: 400 },
    );
  }

  try {
    const token = await getAccessToken();

    const url = new URL(SEARCH_URL);
    url.searchParams.set('q', query);
    url.searchParams.set('useFlexisearch', 'true');
    url.searchParams.set('flatResults', 'true');
    url.searchParams.set('highlightingEnabled', 'false');

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Accept-Language': 'fr',
        'API-Version': 'v2',
      },
      signal: AbortSignal.timeout(ICD_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      // If token expired, clear cache and retry once
      if (response.status === 401) {
        cachedToken = null;
        tokenExpiresAt = 0;
        const newToken = await getAccessToken();
        const retryResponse = await fetch(url.toString(), {
          headers: {
            Authorization: `Bearer ${newToken}`,
            Accept: 'application/json',
            'Accept-Language': 'fr',
            'API-Version': 'v2',
          },
          signal: AbortSignal.timeout(ICD_FETCH_TIMEOUT_MS),
        });
        if (retryResponse.ok) {
          const data = await retryResponse.json();
          return NextResponse.json(data);
        }
      }
      return NextResponse.json(
        { error: 'ICD API request failed' },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('ICD proxy error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
