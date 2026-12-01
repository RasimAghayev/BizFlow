import { auth } from '@/auth';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { hasPermission, type UserRole } from '@/auth';

const protectedRoutes = [
  { path: '/dashboard', roles: ['owner', 'accountant', 'viewer'] },
  { path: '/dashboard/budgets', roles: ['owner', 'accountant'] },
  { path: '/dashboard/recurring', roles: ['owner', 'accountant'] },
  { path: '/dashboard/settings', roles: ['owner'] },
  { path: '/dashboard/analytics', roles: ['owner', 'accountant', 'viewer'] },
];

const publicRoutes = ['/login', '/register', '/api/auth'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await auth();

  // Allow public routes
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Check if route is protected
  const protectedRoute = protectedRoutes.find(route => pathname.startsWith(route.path));
  
  if (protectedRoute) {
    if (!session?.user) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const userRole = (session.user as any).role as UserRole || 'viewer';
    const hasAccess = hasPermission(userRole, protectedRoute.roles);

    if (!hasAccess) {
      return NextResponse.redirect(new URL('/dashboard?error=unauthorized', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/:path*',
  ],
};