export { proxy } from '@/proxy';

export const config = {
  matcher: ['/login', '/', '/ops/:path*'],
};
