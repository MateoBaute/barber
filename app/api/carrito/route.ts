import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { obtenerUsuarioSesion } from "@/lib/auth";

// Nombre de tu tabla de carritos (la de la primera captura).
// Si en tu BBDD se llama distinto (por ejemplo "carrito"), cambialo solo acá.
const TABLA_CARRITOS = "carritos";

interface ProductoRow extends RowDataPacket {
    id: number;
    nombre: string;
    precio: number | string;
    stock: number;
}

interface IdRow extends RowDataPacket {
    id: number;
}

interface ItemRow extends RowDataPacket {
    id: number;
    cantidad: number;
}

interface TotalRow extends RowDataPacket {
    total: string | number;
}

class ErrorNegocio extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export async function POST(request: Request) {
    const sesion = await obtenerUsuarioSesion();
    if (!sesion) {
        return NextResponse.json({
            success: false,
            message: "Iniciá sesión para agregar productos al carrito."
        }, { status: 401 });
    }

    const body = await request.json().catch(() => null);

    const productoId = Number(body?.productoId ?? body?.producto?.id);
    const cantidad = Number(body?.cantidad);

    if (
        !Number.isInteger(productoId) || productoId <= 0 ||
        !Number.isInteger(cantidad) || cantidad <= 0
    ) {
        return NextResponse.json({
            success: false,
            message: "Datos inválidos."
        }, { status: 400 });
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // Bloquea la fila del usuario: si hace dos pedidos a la vez se atienden
        // de a uno y no se crean dos carritos activos.
        await connection.query(
            "SELECT id FROM usuarios WHERE id = ? FOR UPDATE",
            [sesion.userId]
        );

        const [productos] = await connection.query<ProductoRow[]>(
            "SELECT id, nombre, precio, stock FROM productos WHERE id = ?",
            [productoId]
        );
        const producto = productos[0];

        if (!producto) {
            throw new ErrorNegocio("El producto no existe.", 404);
        }
        if (producto.stock <= 0) {
            throw new ErrorNegocio(`"${producto.nombre}" no tiene stock.`, 409);
        }

        // Carrito activo del usuario; si no tiene, se crea.
        const [carritos] = await connection.query<IdRow[]>(
            `SELECT id FROM ${TABLA_CARRITOS}
             WHERE usuario_id = ? AND estado = 'activo'
             ORDER BY id DESC LIMIT 1`,
            [sesion.userId]
        );
        let carritoId = carritos[0]?.id;

        if (!carritoId) {
            const [nuevo] = await connection.query<ResultSetHeader>(
                `INSERT INTO ${TABLA_CARRITOS} (usuario_id) VALUES (?)`,
                [sesion.userId]
            );
            carritoId = nuevo.insertId;
        }

        const [items] = await connection.query<ItemRow[]>(
            "SELECT id, cantidad FROM carrito_items WHERE carrito_id = ? AND producto_id = ?",
            [carritoId, productoId]
        );
        const item = items[0];
        const enCarrito = item?.cantidad ?? 0;

        if (enCarrito + cantidad > producto.stock) {
            const disponibles = producto.stock - enCarrito;
            throw new ErrorNegocio(
                disponibles <= 0
                    ? `Ya tenés en el carrito todo el stock disponible de "${producto.nombre}".`
                    : `Solo podés agregar ${disponibles} unidad(es) más de "${producto.nombre}".`,
                409
            );
        }

        if (item) {
            await connection.query(
                "UPDATE carrito_items SET cantidad = ?, precio_unitario = ? WHERE id = ?",
                [enCarrito + cantidad, producto.precio, item.id]
            );
        } else {
            await connection.query(
                `INSERT INTO carrito_items (carrito_id, producto_id, cantidad, precio_unitario)
                 VALUES (?, ?, ?, ?)`,
                [carritoId, productoId, cantidad, producto.precio]
            );
        }

        await connection.query(
            `UPDATE ${TABLA_CARRITOS} SET fecha_actualizacion = NOW() WHERE id = ?`,
            [carritoId]
        );

        const [totales] = await connection.query<TotalRow[]>(
            "SELECT COALESCE(SUM(cantidad), 0) AS total FROM carrito_items WHERE carrito_id = ?",
            [carritoId]
        );

        await connection.commit();

        return NextResponse.json({
            success: true,
            message: "Producto agregado al carrito.",
            totalItems: Number(totales[0].total)
        }, { status: 200 });

    } catch (error) {
        await connection.rollback();

        if (error instanceof ErrorNegocio) {
            return NextResponse.json({
                success: false,
                message: error.message
            }, { status: error.status });
        }

        console.error("Error en POST /api/carrito:", error);
        return NextResponse.json({
            success: false,
            message: "Error al agregar el producto al carrito."
        }, { status: 500 });

    } finally {
        connection.release();
    }
}