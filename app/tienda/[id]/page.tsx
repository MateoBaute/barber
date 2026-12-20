'use client'

import Cards from '@/app/components/tienda/cards'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'

interface Producto {
  id: number
  nombre: string
  marca: string
  descripcion: string
  categoria: string
  precio: number
  stock: number
  img: string
}

export default function ProductoDetalle() {
  const [LoggedIn, setLoggedIn] = useState(false);
  const [productos, setProductos] = useState<Producto[]>([]);

  const { id } = useParams<{ id: string }>()
  const [resultado, setResultado] = useState<{
    id: string
    producto: Producto | null
    error: string | null
  } | null>(null)
  const cargando = resultado?.id !== id
  const producto = cargando ? null : resultado?.producto ?? null
  const error = cargando ? null : resultado?.error ?? null


  const checkLoginStatus = async () => {
    const response = fetch('/api/auth/me', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    const data = (await response).json()
    if ((await data).success) {
      setLoggedIn(true);
    } else {
      setLoggedIn(false);
    }
  }

  function agregarCarrito() {
    if (!producto) return
  }


  async function fetchProductos() {
    try {
      const response = await fetch('/api/productos', {
        method: 'GET',
        headers: { 'Contetn-Type': 'application/json' }
      })
      const data = await response.json()
      if (response.ok) {
        setProductos(data.productos)
      }
    } catch (error) {
      console.error('Error fetching productos:', error)
    }
  }

  useEffect(() => {
    fetchProductos();
    checkLoginStatus();

    let activo = true

    async function cargarProducto() {
      try {
        const respuesta = await fetch('/api/productos')
        if (!respuesta.ok) {
          throw new Error('No se pudo cargar el producto.')
        }

        const datos: { productos: Producto[] } = await respuesta.json()
        const encontrado = datos.productos.find(
          (item) => String(item.id) === id
        )

        if (activo) {
          setResultado({
            id,
            producto: encontrado ?? null,
            error: null,
          })
        }
      } catch {
        if (activo) {
          setResultado({
            id,
            producto: null,
            error: 'No se pudo cargar el producto. Inténtalo nuevamente más tarde.',
          })
        }
      }
    }

    cargarProducto()

    return () => {
      activo = false
    }
  }, [id])

  if (cargando) {
    return (
      <main className="w-full py-12 text-foreground">
        <p className="text-center text-text-secondary">Cargando producto...</p>
      </main>
    )
  }

  if (error || !producto) {
    return (
      <main className="w-full py-12 text-foreground">
        <section className="mx-auto max-w-xl rounded-3xl border border-surface-border bg-surface/70 p-8 text-center">
          <h1 className="text-2xl font-semibold">
            {error ? 'No se pudo mostrar el producto' : 'Producto no encontrado'}
          </h1>
          {error && <p className="mt-3 text-text-secondary">{error}</p>}
          <Link
            href="/tienda"
            className="mt-6 inline-flex rounded-xl border border-accent/40 px-5 py-3 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent hover:text-accent-text-on"
          >
            Volver a la tienda
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="relative left-1/2 min-h-screen w-[calc(100vw-2rem)] -translate-x-1/2 bg-background text-foreground">
      <div className="mx-auto w-full max-w-5xl">
        <nav aria-label="Navegación" className="mb-6 text-left">
          <Link
            href="/tienda"
            className="text-sm font-medium text-text-secondary transition hover:text-accent"
          >
            ← Volver a la tienda
          </Link>
        </nav>

        <article className="w-full grid overflow-hidden rounded-3xl border border-surface-border bg-surface/70 shadow-xl shadow-black/10 md:grid-cols-2">
          <figure className="m-0 flex min-h-80 items-center justify-center bg-surface p-8 sm:min-h-104 sm:p-12">
            {producto.img ? (
              <img
                src={producto.img}
                alt={producto.nombre}
                className="aspect-square w-full max-w-sm rounded-2xl object-cover"
              />
            ) : (
              <div
                aria-label="Imagen del producto no disponible"
                className="flex aspect-square w-full max-w-sm items-center justify-center rounded-2xl border border-dashed border-surface-border bg-background/60"
              >
                <span className="text-sm text-text-muted">
                  Imagen del producto
                </span>
              </div>
            )}
          </figure>

          <section className="flex flex-col p-6 text-left sm:p-10">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              {producto.categoria}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {producto.nombre}
            </h1>
            <p className="mt-2 text-sm text-text-secondary">{producto.marca}</p>

            <p className="mt-8 text-3xl font-semibold tabular-nums text-accent">
              ${producto.precio}
            </p>

            <div className="my-7 h-px w-full bg-surface-border" />

            <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Descripción
            </h2>
            <p className="mt-3 text-sm leading-7 text-text-secondary">
              {producto.descripcion}
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-surface-border pt-6">
              <div>
                <dt className="text-xs uppercase tracking-wider text-text-muted">
                  Marca
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {producto.marca}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-text-muted">
                  Disponibilidad
                </dt>
                <dd className="mt-1 text-sm font-medium text-foreground">
                  {producto.stock > 0 ? 'Disponible' : 'Agotado'}
                </dd>
              </div>
            </dl>
            {LoggedIn ? (
              <button onClick={agregarCarrito} className="mt-8 rounded-lg bg-accent px-6 py-3 text-m font-medium text-accent-foreground hover:bg-accent/80 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 hover:transition hover:duration-300 hover:ease-in-out focus:ring-offset-background">
                Agregar al carrito
              </button>
            ) : (
              <p className="mt-8 text-sm text-text-secondary">
                Inicia sesión para agregar productos al carrito
              </p>
            )}
          </section>
        </article>
        <section className="mt-10 rounded-3xl border border-surface-border bg-surface/70 p-6 shadow-xl shadow-black/10 sm:p-2">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-foreground mt-4 ml-9 ">
              Productos relacionados
            </h2>
            <p className="text-xs text-text-muted mr-9">Deslizá para explorar →</p>
          </div>
          <div className="mx-auto w-full">
            <Cards
              horizontal
              productos={productos
                .filter(
                  (p) =>
                    p.categoria === producto.categoria && p.id !== producto.id
                )
              }
            />
          </div>
        </section>
      </div>
    </main>
  )
}
