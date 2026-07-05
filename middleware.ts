import NextAuth from 'next-auth';
import { authConfig } from './auth.config';

const { auth } = NextAuth(authConfig);

export default auth(() => {
  // Temporarily bypassed for screenshotting
  return;
});

export const config = {
  matcher: ['/app/:path*'],
};
