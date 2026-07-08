import fs from 'fs';
import path from 'path';
import { z } from 'zod';

export const BlogFrontmatterSchema = z.object({
  title: z.string(),
  description: z.string(),
  category: z.string(),
  readingTime: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string().optional(),
  author: z.string(),
  tags: z.array(z.string()),
  coverImage: z.string().optional()
});

export type BlogFrontmatter = z.infer<typeof BlogFrontmatterSchema>;

export interface BlogPost {
  slug: string;
  frontmatter: BlogFrontmatter;
  content: string;
}

const BLOG_DIR = path.join(process.cwd(), 'content/blog');

export function getPostBySlug(slug: string): BlogPost {
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Blog post not found: ${slug}`);
  }

  const rawFileSource = fs.readFileSync(filePath, 'utf8');
  
  const match = rawFileSource.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error(`Invalid MDX frontmatter structure in ${slug}.mdx`);
  }

  const yamlBlock = match[1];
  const content = match[2];

  const frontmatter: Record<string, string | string[]> = {};
  
  const lines = yamlBlock.split('\n');
  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;
    const key = line.slice(0, colonIndex).trim();
    let valStr = line.slice(colonIndex + 1).trim();

    if (valStr.startsWith('"') && valStr.endsWith('"')) {
      valStr = valStr.slice(1, -1);
    } else if (valStr.startsWith("'") && valStr.endsWith("'")) {
      valStr = valStr.slice(1, -1);
    }

    if (valStr.startsWith('[') && valStr.endsWith(']')) {
      try {
        frontmatter[key] = JSON.parse(valStr.replace(/'/g, '"'));
      } catch {
        frontmatter[key] = valStr.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
      }
    } else {
      frontmatter[key] = valStr;
    }
  }

  const parsedFrontmatter = BlogFrontmatterSchema.parse(frontmatter);

  return {
    slug,
    frontmatter: parsedFrontmatter,
    content,
  };
}

export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) {
    return [];
  }

  const files = fs.readdirSync(BLOG_DIR);
  const posts = files
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => {
      const slug = file.replace(/\.mdx$/, '');
      return getPostBySlug(slug);
    });

  return posts.sort((a, b) => new Date(b.frontmatter.publishedAt).getTime() - new Date(a.frontmatter.publishedAt).getTime());
}
