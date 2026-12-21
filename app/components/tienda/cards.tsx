'use client'

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

interface Producto {
    id: number;
    nombre: string;
    marca: string;
    descripcion: string;
    categoria: string;
    precio: number;
    stock: number;
    img: string;
}

export default function Cards({
    productos,
    horizontal = false,
}: {
    productos: Producto[];
    horizontal?: boolean;
}) {
    const trackRef = useRef<HTMLDivElement>(null);
    const [scrollState, setScrollState] = useState({ previous: false, next: false });

    useEffect(() => {
        const track = trackRef.current;
        if (!horizontal || !track) return;

        const updateScrollState = () => {
            const previous = track.scrollLeft > 1;
            const next = track.scrollLeft + track.clientWidth < track.scrollWidth - 1;

            setScrollState((current) =>
                current.previous === previous && current.next === next
                    ? current
                    : { previous, next }
            );
        };

        const frame = requestAnimationFrame(updateScrollState);
        const observer = new ResizeObserver(updateScrollState);
        observer.observe(track);
        track.addEventListener('scroll', updateScrollState, { passive: true });

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            track.removeEventListener('scroll', updateScrollState);
        };
    }, [horizontal, productos.length]);

    function scroll(direction: -1 | 1) {
        const track = trackRef.current;
        const card = track?.querySelector('article');
        if (!track || !card) return;

        const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
        track.scrollBy({
            left: direction * (card.getBoundingClientRect().width + gap),
            behavior: 'smooth',
        });
    }

    const showControls =
        horizontal &&
        productos.length > 0 &&
        (scrollState.previous || scrollState.next);

    return (
        <div className={horizontal ? "flex w-full min-w-0 items-center gap-2 " : "w-full min-w-0"}>
            {showControls && (
                <button
                    type="button"
                    onClick={() => scroll(-1)}
                    disabled={!scrollState.previous}
                    aria-label="Ver productos anteriores"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-surface-border bg-surface text-accent shadow-md transition hover:border-accent hover:bg-accent hover:text-accent-text-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-default disabled:opacity-30 sm:h-10 sm:w-10"
                >
                    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m15 18-6-6 6-6" />
                    </svg>
                </button>
            )}

            {productos.length === 0 ? (
                <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-surface-border bg-surface/40 px-6 py-12 text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-surface-border bg-surface text-text-muted">
                        <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l2.4 12.2a2 2 0 002 1.6h8.8a2 2 0 002-1.6L22 8H6" />
                            <circle cx="10" cy="21" r="1" />
                            <circle cx="18" cy="21" r="1" />
                        </svg>
                    </div>
                    <p className="text-sm font-medium text-text-secondary">No hay productos disponibles.</p>
                </div>
            ) : (
                <div
                    ref={horizontal ? trackRef : undefined}
                    className={horizontal
                        ? "product-carousel-scrollbar mx-1 flex min-w-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-hidden overflow-y-hidden overscroll-x-contain scroll-smooth px-0 py-3"
                        : "grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
                    }
                    role={horizontal ? "region" : undefined}
                    aria-label={horizontal ? "Productos relacionados" : undefined}
                    tabIndex={horizontal ? 0 : undefined}
                >
                    {productos.map((producto) => (
                        <article
                            key={producto.id}
                            className={`group flex h-full flex-col rounded-2xl border border-surface-border bg-surface/70 text-left shadow-sm transition duration-300 hover:border-accent/40 hover:border-2 hover:shadow-xl hover:shadow-black/20 ${
                                horizontal
                                    ? "w-full shrink-0 snap-start sm:w-[calc(50%-0.375rem)] md:w-[calc(33.333%-0.5rem)]"
                                    : "hover:-translate-y-1"
                            }`}
                        >
                            <div className="mb-5 flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-t-2xl border border-surface-border bg-background/70">
                                <svg aria-hidden="true" className="h-10 w-10 text-text-muted/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <rect x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.5" />
                                    <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="1.5" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="m21 15-5-5L5 21" />
                                </svg>
                            </div>
                            <h3 className="h-7 line-clamp-2 text-xl font-semibold leading-snug text-foreground pl-5">{producto.nombre}</h3>
                            <p className="mt-0 h-15 line-clamp-3 text-base leading-7 text-text-secondary pl-5">{producto.descripcion}</p>
                            <p className="mt-0 text-2xl font-semibold tabular-nums text-accent pl-5">${producto.precio}</p>
                            <div className="mt-3 mb-5 px-5 ">
                                <Link
                                    href={`/tienda/${producto.id}`}
                                    className="inline-flex w-full items-center justify-center rounded-xl border border-accent/40 px-4 py-3 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent hover:text-accent-text-on focus:outline-none focus:ring-2 focus:ring-accent/30"
                                >
                                    Ver más
                                </Link>

                            </div>
                        </article>
                    ))}
                </div>
            )}

            {showControls && (
                <button
                    type="button"
                    onClick={() => scroll(1)}
                    disabled={!scrollState.next}
                    aria-label="Ver más productos"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-surface-border bg-surface text-accent shadow-md transition hover:border-accent hover:bg-accent hover:text-accent-text-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-default disabled:opacity-30 sm:h-10 sm:w-10"
                >
                    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m9 18 6-6-6-6" />
                    </svg>
                </button>
            )}

        </div>
    )
}
