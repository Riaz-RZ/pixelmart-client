"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";

export function SalesChart({
  data,
}: {
  data: { month: string; gross: number; net: number }[];
}) {
  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-semibold">Monthly revenue</h2>
      <div className="mt-5 h-72" aria-label="Monthly gross and net revenue chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="month" stroke="var(--muted-foreground)" />
            <YAxis stroke="var(--muted-foreground)" />
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
              }}
            />
            <Line type="monotone" dataKey="gross" stroke="var(--primary)" strokeWidth={2} name="Gross" />
            <Line type="monotone" dataKey="net" stroke="var(--success)" strokeWidth={2} name="Net" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

export function BestSellersChart({
  data,
}: {
  data: { title: string; totalSales: number }[];
}) {
  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-semibold">Best sellers</h2>
      <div className="mt-5 h-72" aria-label="Best selling products chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical">
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis type="number" stroke="var(--muted-foreground)" />
            <YAxis
              type="category"
              dataKey="title"
              width={110}
              stroke="var(--muted-foreground)"
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
              }}
            />
            <Bar dataKey="totalSales" fill="var(--primary)" radius={[0, 6, 6, 0]} name="Sales" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
