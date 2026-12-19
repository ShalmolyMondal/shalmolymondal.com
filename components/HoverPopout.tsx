'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/*
 * Hover pop-out ported from Hoichoi web (PopupPortal.tsx + popup-position.ts):
 * hovering a fully visible card opens an enlarged copy of it, position:fixed on
 * document.body. It is (card width + 120px) x 1.05 wide, sits 56px above the card,
 * is clamped to the viewport, and grows from the card's own size (scale + fade,
 * 150ms ease-out after an 800ms hover-intent delay). At either grid edge it pins
 * to the card edge and grows inwards. Desktop pointers only (>1000px), as on Hoichoi.
 */

const CARD_OFFSET = 120;
const VIEWPORT_MARGIN = 16;
const OVERSCALE = 1.05;
const LIFT = 56;

export function popoutGeometry(card: DOMRect, viewportWidth: number, viewportHeight: number, popupHeight: number, railLeft: number, railRight: number) {
    const width = (card.width + CARD_OFFSET) * OVERSCALE;
    const centred = card.x - (width - card.width) / 2;
    const maxLeft = viewportWidth - width - VIEWPORT_MARGIN;
    const pinLeft = centred < Math.max(VIEWPORT_MARGIN, railLeft);
    const pinRight = !pinLeft && centred + width > Math.min(viewportWidth - VIEWPORT_MARGIN, railRight);
    const left = pinLeft
        ? Math.max(card.x, VIEWPORT_MARGIN)
        : Math.max(VIEWPORT_MARGIN, Math.min(pinRight ? card.x + card.width - width : centred, maxLeft));
    const top = Math.max(VIEWPORT_MARGIN, Math.min(card.y - LIFT, viewportHeight - popupHeight - VIEWPORT_MARGIN));
    return { left, top, width, origin: pinLeft ? 'left' : pinRight ? 'right' : 'center' };
}

function fullyVisible(el: HTMLElement) {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
}

function inside(rect: DOMRect, e: PointerEvent) {
    return e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
}

/** Wraps a grid; every descendant marked `data-popout` gets the hover pop-out. */
export default function HoverPopout({ children, className }: { children: ReactNode; className?: string }) {
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const desktop = window.matchMedia('(min-width: 1001px) and (hover: hover) and (pointer: fine)');
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let anchor: HTMLElement | null = null;
        let popup: HTMLElement | null = null;
        let dismissed: HTMLElement | null = null;

        const close = () => {
            popup?.remove();
            popup = null;
            anchor = null;
        };

        const open = (card: HTMLElement) => {
            close();
            anchor = card;
            const cardRect = card.getBoundingClientRect();
            const rail = root.getBoundingClientRect();
            const viewportWidth = document.documentElement.clientWidth || window.innerWidth;

            const el = card.cloneNode(true) as HTMLElement;
            el.removeAttribute('data-popout');
            el.setAttribute('aria-hidden', 'true');
            el.classList.add('popout-card');
            const first = popoutGeometry(cardRect, viewportWidth, window.innerHeight, 0, rail.left, rail.right);
            Object.assign(el.style, {
                position: 'fixed',
                width: `${first.width}px`,
                left: `${first.left}px`,
                top: `${first.top}px`,
                maxHeight: 'calc(100vh - 32px)',
                overflowY: 'auto',
                zIndex: '50',
                margin: '0',
                willChange: 'transform, opacity',
            });
            document.body.appendChild(el);
            popup = el;

            // Re-clamp with the laid-out height (offsetHeight ignores the entrance scale).
            const g = popoutGeometry(cardRect, viewportWidth, window.innerHeight, el.offsetHeight, rail.left, rail.right);
            el.style.top = `${g.top}px`;
            el.style.transformOrigin = `${g.origin} center`;

            if (typeof el.animate === 'function' && !reducedMotion.matches) {
                el.animate(
                    [
                        { opacity: 0, transform: `scale(${cardRect.width / Math.max(g.width, 1)})` },
                        { opacity: 1, transform: 'scale(1)' },
                    ],
                    { duration: 150, delay: 800, fill: 'both', easing: 'ease-out' },
                );
            }
        };

        const onEnter = (e: PointerEvent) => {
            if (!desktop.matches) return;
            const card = (e.target as Element).closest<HTMLElement>('[data-popout]');
            if (!card || card === anchor || card === dismissed || !root.contains(card) || !fullyVisible(card)) return;
            open(card);
        };

        // Stay open while the pointer is over the card or its pop-out; close otherwise.
        const onMove = (e: PointerEvent) => {
            if (dismissed && !inside(dismissed.getBoundingClientRect(), e)) dismissed = null;
            if (!anchor || !popup) return;
            if (inside(popup.getBoundingClientRect(), e) || inside(anchor.getBoundingClientRect(), e)) return;
            close();
        };
        const onLeaveWindow = (e: PointerEvent) => { if (e.relatedTarget === null) close(); };
        // Removing the pop-out re-fires pointerover on the card beneath it; keep an
        // Escape-dismissed card closed until the pointer actually leaves it.
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape' || !anchor) return;
            dismissed = anchor;
            close();
        };
        const onScroll = (e: Event) => { if (!(e.target instanceof Node && popup?.contains(e.target))) close(); };
        const onBreakpoint = () => { if (!desktop.matches) close(); };

        root.addEventListener('pointerover', onEnter);
        document.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerout', onLeaveWindow, { passive: true });
        window.addEventListener('keydown', onKey);
        window.addEventListener('scroll', onScroll, { passive: true, capture: true });
        window.addEventListener('blur', close);
        desktop.addEventListener('change', onBreakpoint);
        return () => {
            close();
            root.removeEventListener('pointerover', onEnter);
            document.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerout', onLeaveWindow);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('scroll', onScroll, { capture: true });
            window.removeEventListener('blur', close);
            desktop.removeEventListener('change', onBreakpoint);
        };
    }, []);

    return <div ref={rootRef} className={className}>{children}</div>;
}
