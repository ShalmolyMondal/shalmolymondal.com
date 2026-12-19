import { marked } from 'marked';

export interface ParsedMarkdownPost {
    title: string;
    category: string;
    excerpt: string;
    date: string;
    readTime: string;
    image: string;
    featured: boolean;
    content: string;
}

// Optional front matter: simple `key: value` lines between `---` fences.
function splitFrontMatter(source: string) {
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!match) return { meta: {} as Record<string, string>, body: source };

    const meta: Record<string, string> = {};
    match[1].split(/\r?\n/).forEach((line) => {
        const index = line.indexOf(':');
        if (index > 0) meta[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim().replace(/^["']|["']$/g, '');
    });
    return { meta, body: source.slice(match[0].length) };
}

function plainText(markdown: string) {
    return markdown
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/!\[[^\]]*\]\((?:[^()]|\([^)]*\))*\)/g, ' ')
        .replace(/\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, '$1')
        .replace(/[#>*_`~|-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/** Converts an uploaded .md file into a blog entry; the HTML is sanitized again at render time. */
export function parseMarkdownPost(source: string, fallbackTitle = 'Untitled'): ParsedMarkdownPost {
    const { meta, body: rawBody } = splitFrontMatter(source);
    let body = rawBody.trim();

    let title = meta.title ?? '';
    const heading = body.match(/^#\s+(.+)\r?\n?/);
    if (heading) {
        title ||= heading[1].trim();
        body = body.slice(heading[0].length).trim();
    }

    const firstParagraph = body.split(/\r?\n\s*\r?\n/).find((block) => /^[^#>\-*`|!\d]/.test(block.trim())) ?? '';
    const excerpt = meta.excerpt ?? meta.description ?? plainText(firstParagraph).slice(0, 220);
    const words = plainText(body).split(' ').filter(Boolean).length;

    return {
        title: title || fallbackTitle,
        category: meta.category ?? meta.tag ?? '',
        excerpt,
        date: meta.date ?? new Date().toISOString().slice(0, 10),
        readTime: meta.readtime ?? `${Math.max(1, Math.round(words / 200))} min read`,
        image: meta.image ?? '',
        featured: meta.featured === 'true',
        content: marked.parse(body, { async: false, gfm: true }),
    };
}
