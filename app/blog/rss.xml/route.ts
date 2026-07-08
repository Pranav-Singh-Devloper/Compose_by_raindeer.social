import { NextResponse } from 'next/server';
import { getAllPosts } from '@/lib/blog';

export const dynamic = 'force-static';

export async function GET() {
  try {
    const posts = getAllPosts();
    const baseUrl = 'https://compose.raindeer.social';

    const itemsXml = posts
      .map((post) => {
        const itemUrl = `${baseUrl}/blog/${post.slug}`;
        const pubDate = new Date(post.frontmatter.publishedAt).toUTCString();
        return `
    <item>
      <title><![CDATA[${post.frontmatter.title}]]></title>
      <link>${itemUrl}</link>
      <guid isPermaLink="true">${itemUrl}</guid>
      <description><![CDATA[${post.frontmatter.description}]]></description>
      <pubDate>${pubDate}</pubDate>
      <author><![CDATA[${post.frontmatter.author}]]></author>
      <category><![CDATA[${post.frontmatter.category}]]></category>
    </item>`;
      })
      .join('');

    const rssXml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Compose — B2B LinkedIn Strategy & Research</title>
    <link>${baseUrl}/blog</link>
    <description>Data-backed LinkedIn algorithm benchmarks and employee advocacy guides.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/blog/rss.xml" rel="self" type="application/rss+xml" />
    ${itemsXml}
  </channel>
</rss>`;

    return new NextResponse(rssXml.trim(), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to generate RSS feed' }, { status: 500 });
  }
}
