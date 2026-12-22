import Link from 'next/link'
import type { RowDataPacket } from 'mysql2'
import { obtenerUsuarioSesion } from '@/lib/auth'
import db from '@/lib/db'
import CarritoContenido from './contenido'

interface CarritoProducto extends RowDataPacket {
  carrito_item_id: number
  producto_id: number
  nombre: string
  marca: string
  descripcion: string
  img: string | null
  stock: number
  cantidad: number
  precio_unitario: number | string
}

export default async function CarritoPage() {
  const usuario = await obtenerUsuarioSesion()
  let productos: CarritoProducto[] = []

  if (usuario) {
    const [filas] = await db.query<CarritoProducto[]>(
      `SELECT ci.id AS carrito_item_id, p.id AS producto_id,
              p.nombre, p.marca, p.descripcion, p.img, p.stock,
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

        <CarritoContenido
          productosIniciales={productos.map((item) => ({
            carrito_item_id: item.carrito_item_id,
            producto_id: item.producto_id,
            nombre: item.nombre,
            marca: item.marca,
            descripcion: item.descripcion,
            img: item.img,
            stock: item.stock,
            cantidad: item.cantidad,
            precio_unitario: Number(item.precio_unitario),
          }))}
          usuarioAutenticado={Boolean(usuario)}
        />
      </div>
    </main>
  )
}
