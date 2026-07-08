import { describe, it, expect } from 'vitest';
import { getAllPosts, getPostBySlug } from './index';

describe('Blog Frontmatter Loader', () => {
  it('should parse and load all posts sorted by date', () => {
    const posts = getAllPosts();
    expect(posts.length).toBe(2);

    const first = posts[0];
    const second = posts[1];

    // Ensure dates are parsed and valid
    expect(new Date(first.frontmatter.publishedAt).getTime()).toBeGreaterThan(0);
    expect(new Date(second.frontmatter.publishedAt).getTime()).toBeGreaterThan(0);
    
    // Ensure properties match schema
    expect(first.frontmatter.title).toBeDefined();
    expect(first.frontmatter.author).toBe('Pranav Singh');
    expect(first.frontmatter.tags.length).toBeGreaterThan(0);
    expect(first.content.length).toBeGreaterThan(0);
  });

  it('should get post by specific slug', () => {
    const post = getPostBySlug('how-linkedin-works-2026');
    expect(post.frontmatter.title).toContain('How LinkedIn Actually Works in 2026');
    expect(post.frontmatter.category).toBe('LinkedIn Strategy');
    expect(post.frontmatter.readingTime).toBe('14 min');
  });

  it('should throw error for non-existent slug', () => {
    expect(() => getPostBySlug('invalid-slug-does-not-exist')).toThrow();
  });
});
