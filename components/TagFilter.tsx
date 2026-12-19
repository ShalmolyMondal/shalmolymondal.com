'use client';

import { Fragment, useState, type ReactNode } from 'react';

interface TagFilterProps {
    items: { key: string; tag: string; node: ReactNode }[];
    className?: string;
}

const ALL = 'All';

export default function TagFilter({ items, className }: TagFilterProps) {
    const [active, setActive] = useState(ALL);
    const tags = [ALL, ...new Set(items.map((item) => item.tag).filter(Boolean))];
    const visible = active === ALL ? items : items.filter((item) => item.tag === active);

    return (
        <>
            {tags.length > 2 && (
                <div className="flex flex-wrap justify-center gap-2 mb-10" role="group" aria-label="Filter by tag">
                    {tags.map((tag) => (
                        <button
                            key={tag}
                            type="button"
                            aria-pressed={active === tag}
                            onClick={() => setActive(tag)}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                                active === tag
                                    ? 'bg-[#6366F1] text-white border-[#6366F1]'
                                    : 'bg-[#6366F1]/5 text-(--s-accent-2) border-[#6366F1]/20 hover:border-[#6366F1]/50'
                            }`}
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            )}
            <div className={className}>
                {visible.map((item) => (
                    <Fragment key={item.key}>{item.node}</Fragment>
                ))}
            </div>
        </>
    );
}
