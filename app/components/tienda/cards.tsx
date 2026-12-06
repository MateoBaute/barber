'use client'

import { useState, useEffect } from 'react';
import Link from 'next/link';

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

export default function Cards({ productos }: { productos: Producto[] }) {

    return (
        <div className="w-full min-w-0">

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
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {productos.map((producto) => (
                        <article key={producto.id} className="group flex h-full flex-col rounded-2xl border border-surface-border bg-surface/70 p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-xl hover:shadow-black/20 sm:p-6">
                            <div className="mb-5 flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-xl border border-surface-border bg-background/70">
                                <svg aria-hidden="true" className="h-10 w-10 text-text-muted/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <rect x="3" y="3" width="18" height="18" rx="3" strokeWidth="1.5" />
                                    <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="1.5" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="m21 15-5-5L5 21" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-semibold leading-snug text-foreground">{producto.nombre}</h3>
                            <p className="mt-3 line-clamp-3 min-h-18 text-base leading-7 text-text-secondary">{producto.descripcion}</p>
                            <p className="mt-5 text-2xl font-semibold tabular-nums text-accent">${producto.precio}</p>
                            <div className="mt-auto pt-6">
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


        </div>
    )
}
