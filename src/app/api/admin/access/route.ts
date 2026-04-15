import { NextRequest, NextResponse } from 'next/server';

const COOKIE_NAME = 'navme_admin_access';
const DEFAULT_PASSWORD = 'navme-admin-123';

function getExpectedPassword() {
  return process.env.ADMIN_PANEL_PASSWORD ?? DEFAULT_PASSWORD;
}

export async function GET(request: NextRequest) {
  const authorized = request.cookies.get(COOKIE_NAME)?.value === 'granted';
  return NextResponse.json({ authorized });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = body?.password?.trim() ?? '';

    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    if (password !== getExpectedPassword()) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const response = NextResponse.json({ success: true, message: 'Admin access granted' });
    response.cookies.set({
      name: COOKIE_NAME,
      value: 'granted',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return response;
}
