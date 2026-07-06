import type { NextAuthConfig } from 'next-auth';
import LinkedIn from 'next-auth/providers/linkedin';

export const authConfig = {
  providers: [
    LinkedIn({
      clientId: process.env.AUTH_LINKEDIN_ID,
      clientSecret: process.env.AUTH_LINKEDIN_SECRET,
      authorization: {
        params: {
          scope: 'openid profile email w_member_social',
        },
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
} satisfies NextAuthConfig;
