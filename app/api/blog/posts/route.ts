import { NextResponse } from 'next/server';
import { getAllPosts } from '@/lib/blog';

export const dynamic = 'force-static';

export async function GET() {
  try {
    const posts = getAllPosts();
    const metadataList = posts.map(p => ({
      slug: p.slug,
      ...p.frontmatter
    }));
    return NextResponse.json(metadataList);
  } catch {
    return NextResponse.json({ error: 'Failed to load posts' }, { status: 500 });
  }
}
