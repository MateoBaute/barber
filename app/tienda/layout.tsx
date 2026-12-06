'use client'

import Cards from "@/app/components/tienda/cards";
import Filtros from "@/app/components/tienda/filtros";
import { useEffect, useState } from "react";

export default function layoutTienda() {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [productosFiltrados, setProductosFiltrados] = useState<Producto[] | null>(null);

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

    async function fetchProductos() {
        try {
            const response = await fetch('http://localhost:3000/api/productos', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });
            if (!response.ok) {
                throw new Error('Error fetching productos');
            }
            const data = await response.json();
            setProductos(data.productos.filter((producto: Producto) => producto.stock > 0));
        } catch (error) {
            console.error('Error fetching productos:', error);
        }
    }

    useEffect(() => {
        fetchProductos();
    }, []);



    return (
        <main className="relative left-1/2 min-h-screen w-[calc(100vw-2rem)] -translate-x-1/2 bg-background text-foreground">
            <div className="mx-auto max-w-400 px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <header className="mb-8 border-b border-surface-border pb-6 sm:mb-10">
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Tienda</h1>
                </header>
                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-8">
                    <aside className="w-full lg:sticky lg:top-6">
                        <Filtros productos={productos} onBuscar={setProductosFiltrados} />
                    </aside>
                    <section className="min-w-0">
                        <Cards productos={productosFiltrados ?? productos} />
                    </section>
                </div>
            </div>
        </main>
    )
}
