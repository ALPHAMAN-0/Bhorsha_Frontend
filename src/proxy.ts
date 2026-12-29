import { type NextRequest, NextResponse } from 'next/server';
import { parseProfile, TOKEN_COOKIE, USER_COOKIE } from '@/lib/auth/cookies';
import { canVisit, HOME_BY_ROLE, loginPageFor, type Role } from '@/lib/auth/roles';
import { readClaims, secondsLeft } from '@/lib/auth/token';

/**
 * The role behind the request. The access token lasts 15 minutes; after that the profile cookie,
 * kept as long as the login, still says who this is, and the page renews the token when it loads
 * (lib/api/keep-alive.ts). Renewing here could use a refresh token twice, which ends the login.
 */
function roleOf(request: NextRequest): Role | null {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const claims = token ? readClaims(token) : null;
  if (claims && secondsLeft(claims) > 0) return claims.role;
  return parseProfile(request.cookies.get(USER_COOKIE)?.value)?.role ?? null;
}

/** The welcome, login and sign-up pages: for visitors only. Members go home. */
const VISITOR_PAGES = ['/', '/login', '/login/staff', '/register', '/register/driver'];

/**
 * Runs before every page in the matcher. An optimistic check from the cookies
 * alone: who is logged in and which area their role may open. The backend still
 * authorizes every API call, so this only keeps people on the right pages.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const role = roleOf(request);

  // A page sends people here when the API ends their login. They must see the form even if a cookie
  // still names them, or they would bounce between the two pages.
  if (pathname.startsWith('/login') && request.nextUrl.searchParams.get('reason') === 'expired') return NextResponse.next();

  if (VISITOR_PAGES.includes(pathname)) {
    return role ? NextResponse.redirect(new URL(HOME_BY_ROLE[role], request.url)) : NextResponse.next();
  }

  if (!role) {
    const login = new URL(loginPageFor(pathname), request.url);
    login.searchParams.set('next', pathname + search);
    return NextResponse.redirect(login);
  }

  if (!canVisit(role, pathname)) {
    return NextResponse.redirect(new URL(HOME_BY_ROLE[role], request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/login/:path*',
    '/register/:path*',
    '/report-problem',
    '/rider/:path*',
    '/driver/:path*',
    '/ops/:path*',
    '/account/:path*',
  ],
};
