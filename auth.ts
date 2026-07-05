import NextAuth from 'next-auth';
import { db } from '@/lib/db/client';
import { users, linkedinConnections, auditLog } from '@/lib/db/schema';
import { encrypt } from '@/lib/crypto';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    {
      id: 'linkedin',
      name: 'LinkedIn',
      type: 'oidc',
      issuer: 'https://www.linkedin.com/oauth',
      clientId: process.env.AUTH_LINKEDIN_ID,
      clientSecret: process.env.AUTH_LINKEDIN_SECRET,
      authorization: {
        params: {
          scope: 'openid profile email w_member_social',
        },
      },
      client: {
        token_endpoint_auth_method: 'client_secret_post',
      },
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
        };
      },
    },
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'linkedin' || !profile?.sub) {
        return true;
      }
      
      const sub = profile.sub;
      const email = profile.email;
      const name = profile.name;
      const avatarUrl = profile.picture as string | undefined;
      
      try {
        // 1. Upsert User
        const [upsertedUser] = await db
          .insert(users)
          .values({
            liSub: sub,
            email,
            name,
            avatarUrl,
            tz: 'UTC',
          })
          .onConflictDoUpdate({
            target: users.liSub,
            set: {
              email,
              name,
              avatarUrl,
            },
          })
          .returning();
          
        if (!upsertedUser) {
          throw new Error('Failed to upsert user');
        }
        
        // 2. Encrypt tokens and upsert connection
        const accessToken = account.access_token;
        if (!accessToken) {
          throw new Error('No access token returned from LinkedIn');
        }
        
        const accessTokenEnc = encrypt(accessToken);
        const refreshTokenEnc = account.refresh_token ? encrypt(account.refresh_token) : null;
        
        const expiresAt = account.expires_at 
          ? new Date(account.expires_at * 1000) 
          : new Date(Date.now() + (account.expires_in ?? 3600) * 1000);
          
        const scopes = account.scope 
          ? account.scope.split(/[\s,]+/) 
          : ['openid', 'profile', 'email', 'w_member_social'];
          
        await db
          .insert(linkedinConnections)
          .values({
            userId: upsertedUser.id,
            personUrn: `urn:li:person:${sub}`,
            accessTokenEnc,
            refreshTokenEnc,
            tokenExpiresAt: expiresAt,
            scopes,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: linkedinConnections.userId,
            set: {
              personUrn: `urn:li:person:${sub}`,
              accessTokenEnc,
              refreshTokenEnc,
              tokenExpiresAt: expiresAt,
              scopes,
              updatedAt: new Date(),
            },
          });
          
        // 3. Log to auditLog (no tokens in meta)
        await db.insert(auditLog).values({
          userId: upsertedUser.id,
          action: 'sign_in',
          meta: {},
        });
        
        // Set user ID on NextAuth user object
        user.id = upsertedUser.id;
        
        return true;
      } catch (err) {
        // Log locally for debugging, return false to reject sign-in
        // Note: ESLint bans console only under app/api/proxy/**, so this console.error is allowed here.
        console.error('Error during signIn callback:', err);
        return false;
      }
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
  },
  cookies: {
    sessionToken: {
      name: 'next-auth.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
});
