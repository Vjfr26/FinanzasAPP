import { NextResponse } from 'next/server';
import Database from 'better-sqlite3';
import path from 'path';

export async function GET() {
  try {
    // Definir la ruta absoluta a la base de datos
    const dbPath = path.resolve('/home/victor/Documents/Proyectos/FinanzasAPP-main/facturas.db');
    
    const db = new Database(dbPath, { readonly: true });
    
    const facturas = db.prepare('SELECT * FROM facturas ORDER BY fecha DESC').all();
    
    db.close();
    
    return NextResponse.json(facturas);
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Error al conectar con la base de datos' }, { status: 500 });
  }
}
