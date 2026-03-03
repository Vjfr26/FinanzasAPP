"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import CardBox from "@/components/finance/common/CardBox";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ApexOptions } from "apexcharts";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface MonthlyChartData {
    series: ApexAxisChartSeries;
    xaxis: ApexOptions['xaxis'];
}

const chartDataByYear: Record<string, MonthlyChartData> = {
    "Año 2025": {
        series: [
            { name: "Ingresos", data: [1500, 2700, 2200, 3000, 1500, 1000, 1400, 2400, 1900, 2300, 1400, 1100] },
            { name: "Gastos", data: [1800, 1100, 2500, 1500, 600, 1800, 1200, 2300, 1900, 2300, 1200, 2500] },
        ],
        xaxis: { categories: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"] },
    },
    "Año 2024": {
        series: [
            { name: "Ingresos", data: [2000, 2500, 2800, 3000, 2000, 1500, 2300, 1500, 1000, 1400, 2400, 1900] },
            { name: "Gastos", data: [1200, 1500, 2000, 1000, 800, 1300, 1500, 600, 1800, 1200, 2300, 1900] },
        ],
        xaxis: { categories: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"] },
    },
};

const baseChartOptions: ApexOptions = {
    chart: {
        toolbar: { show: false },
        type: "bar",
        fontFamily: "inherit",
        foreColor: "#7C8FAC",
        height: 310,
        width: "100%",
    },
    colors: ["#5d87ff", "#49beff"],
    plotOptions: {
        bar: {
            horizontal: false,
            columnWidth: "30%",
            borderRadius: 4,
        },
    },
    dataLabels: { enabled: false },
    legend: { show: true, position: 'top', horizontalAlign: 'right' },
    grid: { borderColor: "rgba(0,0,0,0.1)", strokeDashArray: 3 },
    yaxis: {
        labels: { formatter: (val) => `$${val}` },
    },
    tooltip: {
        theme: "dark",
        y: { formatter: (val) => `$${val}` },
    },
};

const CashFlowOverview: React.FC = () => {
    const [selectedYear, setSelectedYear] = useState<keyof typeof chartDataByYear>("Año 2025");

    const ChartOptions: ApexOptions = {
        ...baseChartOptions,
        xaxis: {
            ...chartDataByYear[selectedYear].xaxis,
            axisBorder: { show: false },
            axisTicks: { show: false },
        },
    };

    return (
        <CardBox className="h-full w-full">
            <div className="sm:flex items-center justify-between mb-6">
                <div>
                    <h5 className="text-lg font-bold">Flujo de Caja</h5>
                    <p className="text-sm text-muted-foreground">Resumen de ingresos vs gastos</p>
                </div>
                <div className="sm:mt-0 mt-4">
                    <Select
                        value={selectedYear}
                        onValueChange={(val) => setSelectedYear(val as keyof typeof chartDataByYear)}
                    >
                        <SelectTrigger className="w-[140px]">
                            <SelectValue placeholder="Seleccionar Año" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.keys(chartDataByYear).map((year) => (
                                <SelectItem key={year} value={year}>{year}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <Chart
                options={ChartOptions}
                series={chartDataByYear[selectedYear].series}
                type="bar"
                height={320}
                width="100%"
            />
        </CardBox>
    );
};

export default CashFlowOverview;
