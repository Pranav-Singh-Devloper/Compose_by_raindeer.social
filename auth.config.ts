import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
  providers: [
    {
      id: 'linkedin',
      name: 'LinkedIn',
      type: 'oauth',
      clientId: process.env.AUTH_LINKEDIN_ID,
      clientSecret: process.env.AUTH_LINKEDIN_SECRET,
      authorization: {
        url: 'https://www.linkedin.com/oauth/v2/authorization',
        params: {
          scope: 'openid profile email w_member_social',
        },
      },
      token: {
        url: 'https://www.linkedin.com/oauth/v2/accessToken',
        async request({
          provider,
          params,
        }: {
          provider: { clientId?: string; clientSecret?: string };
          params: { code?: string; redirect_uri?: string; grant_type?: string };
        }) {
          console.log('Custom Token Request: Initiating exchange...');
          console.log('Request Params:', {
            grant_type: 'authorization_code',
            code: params.code ? 'PRESENT' : 'MISSING',
            redirect_uri: params.redirect_uri,
            client_id: provider.clientId,
          });

          const body = new URLSearchParams();
          body.append('grant_type', 'authorization_code');
          body.append('code', params.code ?? '');
          body.append('redirect_uri', params.redirect_uri ?? '');
          body.append('client_id', provider.clientId ?? '');
          body.append('client_secret', provider.clientSecret ?? '');

          const res = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: body.toString(),
          });

          if (!res.ok) {
            const errBody = await res.text();
            console.error('Custom Token Request Failed. Status:', res.status, 'Body:', errBody);
            throw new Error(`LinkedIn token request failed: ${res.status} ${errBody}`);
          }

          const tokens = await res.json();
          console.log('Custom Token Request: Successful!');
          return { tokens };
        },
      },
      userinfo: 'https://api.linkedin.com/v2/userinfo',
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
  session: {
    strategy: 'jwt',
  },
} satisfies NextAuthConfig;
