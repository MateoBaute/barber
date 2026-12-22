'use client'

import Link from 'next/link'
import { useState } from 'react'

interface CarritoProducto {
  carrito_item_id: number
  producto_id: number
  nombre: string
  marca: string
  descripcion: string
  img: string | null
  stock: number
  cantidad: number
  precio_unitario: number
}

function esObjeto(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function leerRespuesta(response: Response): Promise<Record<string, unknown>> {
  let resultado: unknown
  try {
    resultado = await response.json()
  } catch {
    throw new Error('El servidor devolvió una respuesta inválida.')
  }

  if (!esObjeto(resultado)) {
    throw new Error('El servidor devolvió una respuesta inválida.')
  }

  return resultado
}

function validarRespuesta(
  response: Response,
  resultado: Record<string, unknown>,
  mensajeAlternativo: string
) {
  if (!response.ok || resultado.success !== true) {
    throw new Error(
      typeof resultado.message === 'string'
        ? resultado.message
        : mensajeAlternativo
    )
  }
}

const formatoPrecio = new Intl.NumberFormat('es-UY', {
  style: 'currency',
  currency: 'UYU',
})

export default function CarritoContenido({
  productosIniciales,
  usuarioAutenticado,
}: {
  productosIniciales: CarritoProducto[]
  usuarioAutenticado: boolean
}) {
  const [productos, setProductos] = useState(productosIniciales)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [itemsEnProceso, setItemsEnProceso] = useState<number[]>([])
  const [itemsEliminando, setItemsEliminando] = useState<number[]>([])

  async function quitarProducto(producto: CarritoProducto) {
    const itemId = producto.carrito_item_id
    setError('')
    setMensaje('')
    setItemsEnProceso((actuales) => [...actuales, itemId])
    setItemsEliminando((actuales) => [...actuales, itemId])

    try {
      const response = await fetch('/api/carrito', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId }),
      })

      const resultado = await leerRespuesta(response)
      validarRespuesta(
        response,
        resultado,
        'No se pudo eliminar el producto del carrito.'
      )

      setProductos((actuales) =>
        actuales.filter((item) => item.carrito_item_id !== itemId)
      )
      setMensaje(`${producto.nombre} se eliminó del carrito.`)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Error inesperado.')
    } finally {
      setItemsEnProceso((actuales) =>
        actuales.filter((id) => id !== itemId)
      )
      setItemsEliminando((actuales) =>
        actuales.filter((id) => id !== itemId)
      )
    }
  }

  async function actualizarCantidad(
    producto: CarritoProducto,
    cantidad: number
  ) {
    const itemId = producto.carrito_item_id
    setError('')
    setMensaje('')
    setItemsEnProceso((actuales) => [...actuales, itemId])

    try {
      const response = await fetch('/api/carrito', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, cantidad }),
      })
      const resultado = await leerRespuesta(response)
      validarRespuesta(
        response,
        resultado,
        'No se pudo actualizar la cantidad del producto.'
      )

      if (
        typeof resultado.cantidad !== 'number' ||
        resultado.cantidad !== cantidad
      ) {
        throw new Error('El servidor devolvió una cantidad inesperada.')
      }

      const cantidadActualizada = resultado.cantidad
      setProductos((actuales) =>
        actuales.map((item) =>
          item.carrito_item_id === itemId
            ? { ...item, cantidad: cantidadActualizada }
            : item
        )
      )
      setMensaje(`Cantidad de ${producto.nombre} actualizada.`)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Error inesperado.')
    } finally {
      setItemsEnProceso((actuales) =>
        actuales.filter((id) => id !== itemId)
      )
    }
  }

  const total = productos.reduce(
    (suma, item) => suma + item.precio_unitario * item.cantidad,
    0
  )

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_27rem] lg:gap-8">
      <section aria-labelledby="productos-carrito" className="min-w-0">
        <h2
          id="productos-carrito"
          className="mb-4 text-left text-lg font-semibold"
        >
          Productos {productos.length > 0 && `(${productos.length})`}
        </h2>
        <p role="status" aria-live="polite" className="sr-only">
          {mensaje}
        </p>
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {!usuarioAutenticado ? (
          <div className="rounded-2xl border border-surface-border bg-surface/70 p-8 text-left">
            <h3 className="text-lg font-semibold">Iniciá sesión para ver tu carrito</h3>
            <p className="mt-2 text-sm text-text-secondary">
              Los productos de tu carrito están asociados a tu cuenta.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-flex rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-text-on transition hover:bg-accent-strong"
            >
              Iniciar sesión
            </Link>
          </div>
        ) : productos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-surface-border bg-surface/40 p-8 text-left">
            <h3 className="text-lg font-semibold">Tu carrito está vacío</h3>
            <p className="mt-2 text-sm text-text-secondary">
              Explorá la tienda y agregá los productos que quieras comprar.
            </p>
            <Link
              href="/tienda"
              className="mt-5 inline-flex rounded-xl border border-accent/40 px-5 py-3 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent hover:text-accent-text-on"
            >
              Ir a la tienda
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {productos.map((item) => (
              <li
                key={item.carrito_item_id}
                className="flex min-w-0 gap-4 rounded-2xl border border-surface-border bg-surface/70 p-4 text-left shadow-sm sm:gap-5 sm:p-5"
              >
                <Link
                  href={`/tienda/${item.producto_id}`}
                  className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-surface-border bg-background/70 sm:h-32 sm:w-32"
                  aria-label={`Ver ${item.nombre}`}
                >
                  {item.img ? (
                    <img
                      src={item.img}
                      alt={item.nombre}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="px-2 text-center text-xs text-text-muted">
                      Sin imagen
                    </span>
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                    {item.marca}
                  </p>
                  <Link
                    href={`/tienda/${item.producto_id}`}
                    className="mt-1 truncate text-base font-semibold text-foreground transition hover:text-accent sm:text-lg"
                  >
                    {item.nombre}
                  </Link>
                  <p className="mt-1 line-clamp-2 text-sm text-text-secondary">
                    {item.descripcion}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          actualizarCantidad(item, item.cantidad - 1)
                        }
                        aria-label={`Disminuir cantidad de ${item.nombre}`}
                        disabled={
                          itemsEnProceso.includes(item.carrito_item_id) ||
                          item.cantidad <= 1
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border text-lg font-semibold text-foreground transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        −
                      </button>
                      <span
                        aria-label={`Cantidad: ${item.cantidad}`}
                        className="min-w-6 text-center text-sm font-medium tabular-nums"
                      >
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          actualizarCantidad(item, item.cantidad + 1)
                        }
                        aria-label={`Aumentar cantidad de ${item.nombre}`}
                        disabled={
                          itemsEnProceso.includes(item.carrito_item_id) ||
                          item.cantidad >= item.stock
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border text-lg font-semibold text-foreground transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        +
                      </button>
                      <span className="text-sm text-text-secondary">
                        × {formatoPrecio.format(item.precio_unitario)}
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums text-accent">
                      {formatoPrecio.format(
                        item.precio_unitario * item.cantidad
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => quitarProducto(item)}
                    aria-label={`Quitar ${item.nombre} del carrito`}
                    disabled={itemsEnProceso.includes(item.carrito_item_id)}
                    className="mt-3 self-start text-sm font-medium text-danger transition hover:text-danger/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 disabled:cursor-wait disabled:opacity-60"
                  >
                    {itemsEliminando.includes(item.carrito_item_id)
                      ? 'Eliminando...'
                      : 'Quitar del carrito'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside
        aria-labelledby="resumen-compra"
        className="h-fit rounded-2xl border border-surface-border bg-surface/70 p-5 text-left shadow-lg shadow-black/10 sm:p-6 lg:sticky lg:top-24"
      >
        <h2 id="resumen-compra" className="text-lg font-semibold">
          Resumen de compra
        </h2>
        {productos.length > 0 ? (
          <ul className="mt-5 divide-y divide-surface-border">
            {productos.map((item) => (
              <li
                key={item.carrito_item_id}
                className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-3"
              >
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-medium text-foreground">
                    {item.nombre}
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    {item.cantidad} ×{' '}
                    {formatoPrecio.format(item.precio_unitario)}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">
                  {formatoPrecio.format(
                    item.precio_unitario * item.cantidad
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-text-secondary">
            Agregá productos para ver el detalle de tu compra.
          </p>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-surface-border pt-4">
          <span className="text-base font-semibold">Total</span>
          <span className="text-xl font-bold tabular-nums text-accent">
            {formatoPrecio.format(total)}
          </span>
        </div>

        <button
          type="button"
          disabled
          className="mt-5 w-full cursor-not-allowed rounded-xl bg-accent px-5 py-3 font-semibold text-accent-text-on opacity-60"
        >
          Pagar
        </button>
        <p className="mt-3 text-center text-xs text-text-muted">
          El pago online para productos estará disponible próximamente.
        </p>
      </aside>
    </div>
  )
}
