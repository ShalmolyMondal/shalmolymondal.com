import Link from 'next/link';
import { notFound } from 'next/navigation';
import sanitizeHtml from 'sanitize-html';
import { getBlogs } from '@/lib/data';

// Stored HTML is re-sanitized on every render: the data file is not a trust boundary.
const allowed: sanitizeHtml.IOptions = {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'del', 'input']),
    allowedAttributes: {
        a: ['href', 'title', 'target', 'rel'],
        img: ['src', 'alt', 'title'],
        code: ['class'],
        input: ['type', 'checked', 'disabled'],
        th: ['align'],
        td: ['align'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { img: ['http', 'https'] },
    transformTags: {
        a: (tagName, attribs) => {
            const external = /^https?:/i.test(attribs.href ?? '');
            return { tagName, attribs: external ? { ...attribs, target: '_blank', rel: 'noopener noreferrer' } : attribs };
        },
    },
};

function findPost(id: string) {
    return getBlogs().find((blog) => blog.id === id && blog.content);
}

export function generateStaticParams() {
    return getBlogs().filter((blog) => blog.content).map((blog) => ({ id: blog.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
    const post = findPost(decodeURIComponent((await params).id));
    return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function BlogPostPage({ params }: { params: Promise<{ id: string }> }) {
    const post = findPost(decodeURIComponent((await params).id));
    if (!post?.content) notFound();

    return (
        <div className="min-h-screen bg-(--s-bg) text-(--s-fg)">
            <main className="pt-28 pb-20">
                <article className="max-w-3xl mx-auto px-6">
                    <Link href="/blog" className="text-sm text-(--s-accent-2) hover:text-(--s-fg) transition-colors">← All posts</Link>
                    <div className="flex items-center gap-3 mt-8 mb-4 text-xs text-(--s-muted)">
                        {post.category && (
                            <span className="px-2.5 py-1 bg-[#6366F1]/15 text-(--s-accent-2) font-medium rounded-full border border-[#6366F1]/20">{post.category}</span>
                        )}
                        <span>{post.date}</span>
                        <span>•</span>
                        <span>{post.readTime}</span>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-bold leading-tight tracking-tight mb-10">{post.title}</h1>
                    <div className="blog-prose" dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content, allowed) }} />
                </article>
            </main>
        </div>
    );
}
