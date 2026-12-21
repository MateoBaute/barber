import Link from 'next/link'
import type { RowDataPacket } from 'mysql2'
import { obtenerUsuarioSesion } from '@/lib/auth'
import db from '@/lib/db'

interface CarritoProducto extends RowDataPacket {
  producto_id: number
  nombre: string
  marca: string
  descripcion: string
  img: string | null
  cantidad: number
  precio_unitario: number | string
}

const formatoPrecio = new Intl.NumberFormat('es-UY', {
  style: 'currency',
  currency: 'UYU',
})

export default async function CarritoPage() {
  const usuario = await obtenerUsuarioSesion()
  let productos: CarritoProducto[] = []

  if (usuario) {
    const [filas] = await db.query<CarritoProducto[]>(
      `SELECT p.id AS producto_id, p.nombre, p.marca, p.descripcion, p.img,
              ci.cantidad, ci.precio_unitario
       FROM carritos c
       INNER JOIN carrito_items ci ON ci.carrito_id = c.id
       INNER JOIN productos p ON p.id = ci.producto_id
       WHERE c.usuario_id = ? AND c.estado = 'activo'
       ORDER BY ci.id DESC`,
      [usuario.userId]
    )
    productos = filas
  }

  const total = productos.reduce(
    (suma, item) => suma + Number(item.precio_unitario) * item.cantidad,
    0
  )

  return (
    <main className="relative left-1/2 min-h-screen w-[calc(100vw-2rem)] -translate-x-1/2 bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="mb-8 flex flex-col gap-4 border-b border-surface-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="text-left">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Tu compra
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Carrito
            </h1>
          </div>
          <Link
            href="/tienda"
            className="text-left text-sm font-medium text-text-secondary transition hover:text-accent sm:text-right"
          >
            ← Seguir comprando
          </Link>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_27rem] lg:gap-8">
          <section aria-labelledby="productos-carrito" className="min-w-0">
            <h2
              id="productos-carrito"
              className="mb-4 text-left text-lg font-semibold"
            >
              Productos {productos.length > 0 && `(${productos.length})`}
            </h2>

            {!usuario ? (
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
                {productos.map((item) => {
                  const precio = Number(item.precio_unitario)

                  return (
                    <li
                      key={item.producto_id}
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
                          <span className="text-sm text-text-secondary">
                            {item.cantidad} × {formatoPrecio.format(precio)}
                          </span>
                          <span className="font-semibold tabular-nums text-accent">
                            {formatoPrecio.format(precio * item.cantidad)}
                          </span>
                        </div>
                      </div>
                    </li>
                  )
                })}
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
                {productos.map((item) => {
                  const precio = Number(item.precio_unitario)

                  return (
                    <li
                      key={item.producto_id}
                      className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-3"
                    >
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-sm font-medium text-foreground">
                          {item.nombre}
                        </p>
                        <p className="mt-1 text-xs text-text-muted">
                          {item.cantidad} × {formatoPrecio.format(precio)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">
                        {formatoPrecio.format(precio * item.cantidad)}
                      </span>
                    </li>
                  )
                })}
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
      </div>
    </main>
  )
}
