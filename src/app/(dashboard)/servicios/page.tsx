"use client";

import React, { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Factura {
  id: number;
  compania: string;
  numero_factura: string;
  fecha: string;
  importe: number;
  estado: string;
  archivo_pdf: string;
  fecha_registro: string;
}

const ServiciosPage = () => {
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/facturas")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setFacturas(data);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const aguasFacturas = facturas.filter((f) => f.compania === "AguasPlanalto");
  const latestAguas = aguasFacturas[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestión de Servicios</h1>
          <p className="text-muted-foreground">Consulta el estado de tus servicios (MEO, Águas) y descarga tus facturas.</p>
        </div>
      </div>

      {/* Service Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* MEO TV Card */}
        <Card className="border-error/20 bg-error/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MEO TV</CardTitle>
            <div className="p-2 bg-error/20 rounded-lg text-error">
              <Icon icon="solar:tv-bold" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-error">Error de Conexión</div>
            <p className="text-xs text-error/70 mt-1">No se pudo sincronizar con MEO</p>
          </CardContent>
        </Card>

        {/* MEO Energia Card */}
        <Card className="border-error/20 bg-error/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MEO Energia</CardTitle>
            <div className="p-2 bg-error/20 rounded-lg text-error">
              <Icon icon="solar:bolt-bold" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-error">Error de Conexión</div>
            <p className="text-xs text-error/70 mt-1">No se pudo sincronizar con MEO</p>
          </CardContent>
        </Card>

        {/* Aguas do Planalto Card */}
        <Card className="border-success/20 bg-success/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Águas do Planalto</CardTitle>
            <div className="p-2 bg-success/20 rounded-lg text-success">
              <Icon icon="solar:water-bold" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold text-success">
              {latestAguas ? `${latestAguas.importe}€` : "Cargando..."}
            </div>
            <p className="text-xs text-success/70 mt-1">
              Último pago: {latestAguas ? latestAguas.fecha : "N/A"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Pagos - Águas do Planalto</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Nº Factura</TableHead>
                <TableHead>Importe</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    Cargando facturas...
                  </TableCell>
                </TableRow>
              ) : aguasFacturas.length > 0 ? (
                aguasFacturas.map((factura) => (
                  <TableRow key={factura.id}>
                    <TableCell>{factura.fecha}</TableCell>
                    <TableCell className="font-medium">{factura.numero_factura}</TableCell>
                    <TableCell>{factura.importe}€</TableCell>
                    <TableCell>
                      <Badge variant={factura.estado.toLowerCase().includes('pagada') ? 'success' : 'outline'}>
                        {factura.estado || 'Procesada'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="gap-2" asChild>
                        <a href={`/api/downloads?file=${encodeURIComponent(factura.archivo_pdf)}`} target="_blank">
                          <Icon icon="solar:download-bold" />
                          PDF
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No se han encontrado facturas registradas.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default ServiciosPage;
