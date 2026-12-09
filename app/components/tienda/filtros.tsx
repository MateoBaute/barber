'use client'

import { servicios } from '@/lib/servicios';
import { useState, useEffect, useRef } from 'react';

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

interface FiltrosProps {
    productos: Producto[];
    onBuscar: (productosFiltrados: Producto[]) => void;
}


export default function Filtros({ productos, onBuscar }: { productos: Producto[]; onBuscar: (productosFiltrados: Producto[]) => void }) {
    const selectRef = useRef<HTMLDivElement>(null);
    

    const [precioMin, setPrecioMin] = useState<number | null>(null);
    const [precioMax, setPrecioMax] = useState<number | null>(null);
    const [categoria, setCategoria] = useState<string>('todas');
    const [marca, setMarca] = useState<string>('todas');
    const [errorFiltro, setErrorFiltro] = useState<string | null>(null);

    const [marcasOpen, setMarcasOpen] = useState(false);
    const [categoriasOpen, setCategoriasOpen] = useState(false);

    function categorias(productos: Producto[]) {
        return [...new Set(productos.map((p) => p.categoria))];
    }

    function marcas(productos: Producto[]) {
        return [...new Set(productos.map((p) => p.marca))];
    }

    function filtrarProductos() {
        if (
            (precioMin !== null && (!Number.isFinite(precioMin) || precioMin < 0)) ||
            (precioMax !== null && (!Number.isFinite(precioMax) || precioMax < 0))
        ) {
            setErrorFiltro('Los precios deben ser números iguales o mayores que cero.');
            return;
        }

        if (precioMin !== null && precioMax !== null && precioMin > precioMax) {
            setErrorFiltro('El precio mínimo no puede superar el precio máximo.');
            return;
        }

        setErrorFiltro(null);

        const productosFiltrados = productos.filter((producto) =>
            (precioMin === null || producto.precio >= precioMin) &&
            (precioMax === null || producto.precio <= precioMax) &&
            (categoria === 'todas' || producto.categoria === categoria) &&
            (marca === 'todas' || producto.marca === marca)
        );

        onBuscar(productosFiltrados);
    }

    function limpiarFiltros() {
        setPrecioMin(null);
        setPrecioMax(null);
        setCategoria('todas');
        setMarca('todas');
        setErrorFiltro(null);
        onBuscar(productos);
    }

    return (
        <section className="rounded-2xl border border-surface-border bg-surface/70 p-5 shadow-lg shadow-black/10">
            <h2 className="mb-5 text-lg font-semibold tracking-tight text-foreground">Filtros</h2>
            <div className="grid grid-cols-1 gap-4">
                <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Precio mínimo"
                    value={precioMin ?? ''}
                    onChange={(event) => {
                        setPrecioMin(event.target.value === '' ? null : event.target.valueAsNumber);
                        setErrorFiltro(null);
                    }}
                    className="w-full rounded-xl border border-surface-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
                />

                <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Precio máximo"
                    value={precioMax ?? ''}
                    onChange={(event) => {
                        setPrecioMax(event.target.value === '' ? null : event.target.valueAsNumber);
                        setErrorFiltro(null);
                    }}
                    className="w-full rounded-xl border border-surface-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/15"
                />

                {/* select categorias */}
                <div className="relative w-full">
                    <button
                        type="button"
                        onClick={() => setCategoriasOpen(!categoriasOpen)}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-surface-border bg-background px-4 py-3 text-left text-sm text-foreground shadow-sm transition hover:border-accent/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    >
                        {categoria !== 'todas' ? (
                            <div className="min-w-0 flex-1">
                                <p className="truncate">{categoria}</p>
                            </div>
                        ) : (
                            <span className="text-text-muted">Categoría</span>
                        )}

                        <div className="shrink-0">
                            <svg
                                className={`h-4 w-4 text-text-secondary transition-transform duration-200 ${categoriasOpen ? 'rotate-180' : ''}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </button>

                    {categoriasOpen && (
                        <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-surface-border bg-surface p-1.5 shadow-xl shadow-black/30">
                            <div className="flex flex-col gap-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCategoria('todas');
                                        setCategoriasOpen(false);
                                    }}
                                    className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${categoria === 'todas'
                                        ? 'bg-accent/10 text-accent'
                                        : 'text-foreground hover:bg-surface-border/50'
                                        }`}
                                >
                                    Todas las categorías
                                </button>
                                {categorias(productos).map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => {
                                            setCategoria(cat);
                                            setCategoriasOpen(false);
                                        }}
                                        className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${categoria === cat
                                            ? 'bg-accent/10 text-accent'
                                            : 'text-foreground hover:bg-surface-border/50'
                                            }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                {/* termina select categorias */}

{/* select marcas */}

                <div ref={selectRef} className="relative w-full">
                    <button
                        type="button"
                        onClick={() => setMarcasOpen(!marcasOpen)}
                        className="flex w-full items-center justify-between gap-4 rounded-xl border border-surface-border bg-background px-4 py-3 text-left text-sm text-foreground shadow-sm transition hover:border-accent/50 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    >
                        {marca !== 'todas' ? (
                            <div className="min-w-0 flex-1">
                                <p className="truncate">{marca}</p>
                            </div>
                        ) : (
                            <span className="text-text-muted">Marca</span>
                        )}

                        <div className="shrink-0">
                            <svg
                                className={`h-4 w-4 text-text-secondary transition-transform duration-200 ${marcasOpen ? 'rotate-180' : ''}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </button>

                    {marcasOpen && (
                        <div className="absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-surface-border bg-surface p-1.5 shadow-xl shadow-black/30">
                            <div className="flex flex-col gap-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMarca('todas');
                                        setMarcasOpen(false);
                                    }}
                                    className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${marca === 'todas'
                                        ? 'bg-accent/10 text-accent'
                                        : 'text-foreground hover:bg-surface-border/50'
                                        }`}
                                >
                                    Todas las marcas
                                </button>
                                {marcas(productos).map((m) => (
                                    <button
                                        key={m.toString()}
                                        type="button"
                                        onClick={() => {
                                            setMarca(m.toString());
                                            setMarcasOpen(false);
                                        }}
                                        className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${marca === m.toString()
                                            ? 'bg-accent/10 text-accent'
                                            : 'text-foreground hover:bg-surface-border/50'
                                            }`}
                                    >
                                        {m.toString()}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

{/* termina select marcas */}


            </div>
            {errorFiltro && (
                <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                    {errorFiltro}
                </p>
            )}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <button
                    type="button"
                    onClick={filtrarProductos}
                    className="rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-text-on shadow-sm transition hover:bg-accent-strong focus:outline-none focus:ring-2 focus:ring-accent/30"
                >
                    Aplicar filtros
                </button>
                <button
                    type="button"
                    onClick={limpiarFiltros}
                    className="rounded-xl border border-surface-border px-4 py-3 text-sm font-medium text-text-secondary transition hover:border-accent/40 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-accent/20"
                >
                    Limpiar filtros
                </button>
            </div>
        </section>
    )
}
