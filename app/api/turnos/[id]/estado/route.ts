import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2";
import { obtenerUsuarioSesion } from "@/lib/auth";
import db from "@/lib/db";

type EstadoTurno = "completado" | "cancelado";

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const sesion = await obtenerUsuarioSesion();
    if (!sesion) {
        return NextResponse.json(
            { success: false, message: "No autenticado." },
            { status: 401 }
        );
    }

    if (sesion.rol !== "admin") {
        return NextResponse.json(
            { success: false, message: "No autorizado." },
            { status: 403 }
        );
    }

    const { id: idParam } = await params;
    const id = Number(idParam);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
            { success: false, message: "El ID del turno no es válido." },
            { status: 400 }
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

    if (
        typeof body !== "object" ||
        body === null ||
        !("estado" in body) ||
        (body.estado !== "completado" && body.estado !== "cancelado")
    ) {
        return NextResponse.json(
            { success: false, message: "El estado del turno no es válido." },
            { status: 400 }
        );
    }

    const estado: EstadoTurno = body.estado;

    try {
        const [result] = await db.execute<ResultSetHeader>(
            "UPDATE turnos SET estado = ? WHERE id = ?",
            [estado, id]
        );

        if (result.affectedRows === 0) {
            return NextResponse.json(
                { success: false, message: "No se encontró el turno." },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { success: true, message: "Estado del turno actualizado." },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error en PATCH /api/turnos/[id]/estado:", error);
        return NextResponse.json(
            { success: false, message: "No se pudo actualizar el estado del turno." },
            { status: 500 }
        );
    }
}
