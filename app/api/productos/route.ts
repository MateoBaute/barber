import { NextResponse } from 'next/server'
import db from '@/lib/db'

export async function GET() {
    try {
        const [rows] = await db.query('select * from productos')
        return NextResponse.json(
            {
                success: true,
                productos: rows 
            },
            { status: 200 }
        )
    } catch (error) {
        console.error("Error en GET /api/productos:", error)
        return NextResponse.json(
            {
                success: false,
                message: "Error al obtener los productos"
            },
            { status: 500 }
        )
    }
}