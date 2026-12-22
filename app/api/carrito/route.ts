import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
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

interface CarritoItemPropietarioRow extends RowDataPacket {
    item_id: number;
    carrito_id: number;
    usuario_id: number;
}

interface CarritoItemActualizableRow extends CarritoItemPropietarioRow {
    stock: number;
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

export async function DELETE(request: Request) {
    const sesion = await obtenerUsuarioSesion();
    if (!sesion) {
        return NextResponse.json(
            { success: false, message: "Iniciá sesión para eliminar productos del carrito." },
            { status: 401 }
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { success: false, message: "El cuerpo de la solicitud no es válido." },
            { status: 400 }
        );
    }

    const itemId = Number(
        typeof body === "object" && body !== null && "itemId" in body
            ? body.itemId
            : NaN
    );
    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
        return NextResponse.json(
            { success: false, message: "El ID del producto del carrito no es válido." },
            { status: 400 }
        );
    }

    let connection: PoolConnection;
    try {
        connection = await db.getConnection();
    } catch (error) {
        console.error("Error al obtener conexión en DELETE /api/carrito:", error);
        return NextResponse.json(
            { success: false, message: "No se pudo eliminar el producto del carrito." },
            { status: 500 }
        );
    }

    try {
        await connection.beginTransaction();

        const [filas] = await connection.query<CarritoItemPropietarioRow[]>(
            `SELECT ci.id AS item_id, ci.carrito_id, c.usuario_id
             FROM carrito_items ci
             INNER JOIN carritos c ON c.id = ci.carrito_id
             WHERE ci.id = ? AND c.estado = 'activo'
             LIMIT 1
             FOR UPDATE`,
            [itemId]
        );
        const carritoItem = filas[0];

        if (!carritoItem || carritoItem.usuario_id !== sesion.userId) {
            await connection.rollback();
            return NextResponse.json(
                { success: false, message: "No se encontró el producto en tu carrito." },
                { status: 404 }
            );
        }

        const [eliminacion] = await connection.query<ResultSetHeader>(
            `DELETE FROM carrito_items
             WHERE id = ? AND carrito_id = ?`,
            [carritoItem.item_id, carritoItem.carrito_id]
        );

        if (eliminacion.affectedRows === 0) {
            await connection.rollback();
            return NextResponse.json(
                { success: false, message: "No se encontró el producto en tu carrito." },
                { status: 404 }
            );
        }

        await connection.query(
            `UPDATE ${TABLA_CARRITOS}
             SET fecha_actualizacion = NOW()
             WHERE id = ? AND usuario_id = ?`,
            [carritoItem.carrito_id, sesion.userId]
        );

        const [totales] = await connection.query<TotalRow[]>(
            `SELECT COALESCE(SUM(ci.cantidad), 0) AS total
             FROM carrito_items ci
             WHERE ci.carrito_id = ?`,
            [carritoItem.carrito_id]
        );

        await connection.commit();

        return NextResponse.json(
            {
                success: true,
                message: "Producto eliminado del carrito.",
                totalItems: Number(totales[0].total),
            },
            { status: 200 }
        );
    } catch (error) {
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Error al revertir DELETE /api/carrito:", rollbackError);
        }

        console.error("Error en DELETE /api/carrito:", error);
        return NextResponse.json(
            { success: false, message: "No se pudo eliminar el producto del carrito." },
            { status: 500 }
        );
    } finally {
        connection.release();
    }
}

export async function PATCH(request: Request) {
    const sesion = await obtenerUsuarioSesion();
    if (!sesion) {
        return NextResponse.json(
            { success: false, message: "Iniciá sesión para actualizar tu carrito." },
            { status: 401 }
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { success: false, message: "El cuerpo de la solicitud no es válido." },
            { status: 400 }
        );
    }

    const itemId = Number(
        typeof body === "object" && body !== null && "itemId" in body
            ? body.itemId
            : NaN
    );
    const cantidad = Number(
        typeof body === "object" && body !== null && "cantidad" in body
            ? body.cantidad
            : NaN
    );
    if (
        !Number.isSafeInteger(itemId) || itemId <= 0 ||
        !Number.isSafeInteger(cantidad) || cantidad <= 0
    ) {
        return NextResponse.json(
            { success: false, message: "El producto o la cantidad no son válidos." },
            { status: 400 }
        );
    }

    let connection: PoolConnection;
    try {
        connection = await db.getConnection();
    } catch (error) {
        console.error("Error al obtener conexión en PATCH /api/carrito:", error);
        return NextResponse.json(
            { success: false, message: "No se pudo actualizar la cantidad del producto." },
            { status: 500 }
        );
    }

    try {
        await connection.beginTransaction();

        const [filas] = await connection.query<CarritoItemActualizableRow[]>(
            `SELECT ci.id AS item_id, ci.carrito_id, c.usuario_id, p.stock
             FROM carrito_items ci
             INNER JOIN carritos c ON c.id = ci.carrito_id
             INNER JOIN productos p ON p.id = ci.producto_id
             WHERE ci.id = ? AND c.estado = 'activo'
             LIMIT 1
             FOR UPDATE`,
            [itemId]
        );
        const carritoItem = filas[0];

        if (!carritoItem || carritoItem.usuario_id !== sesion.userId) {
            await connection.rollback();
            return NextResponse.json(
                { success: false, message: "No se encontró el producto en tu carrito." },
                { status: 404 }
            );
        }

        if (cantidad > carritoItem.stock) {
            await connection.rollback();
            return NextResponse.json(
                {
                    success: false,
                    message: `Solo hay ${carritoItem.stock} unidad(es) disponibles.`,
                    stock: carritoItem.stock,
                },
                { status: 409 }
            );
        }

        await connection.query(
            `UPDATE carrito_items
             SET cantidad = ?
             WHERE id = ? AND carrito_id = ?`,
            [cantidad, carritoItem.item_id, carritoItem.carrito_id]
        );

        await connection.query(
            `UPDATE ${TABLA_CARRITOS}
             SET fecha_actualizacion = NOW()
             WHERE id = ? AND usuario_id = ?`,
            [carritoItem.carrito_id, sesion.userId]
        );

        const [totales] = await connection.query<TotalRow[]>(
            `SELECT COALESCE(SUM(ci.cantidad), 0) AS total
             FROM carrito_items ci
             WHERE ci.carrito_id = ?`,
            [carritoItem.carrito_id]
        );

        await connection.commit();

        return NextResponse.json(
            {
                success: true,
                message: "Cantidad actualizada.",
                cantidad,
                totalItems: Number(totales[0].total),
            },
            { status: 200 }
        );
    } catch (error) {
        try {
            await connection.rollback();
        } catch (rollbackError) {
            console.error("Error al revertir PATCH /api/carrito:", rollbackError);
        }

        console.error("Error en PATCH /api/carrito:", error);
        return NextResponse.json(
            { success: false, message: "No se pudo actualizar la cantidad del producto." },
            { status: 500 }
        );
    } finally {
        connection.release();
    }
}