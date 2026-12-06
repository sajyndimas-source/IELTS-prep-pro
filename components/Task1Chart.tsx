import React from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';

const COLORS = ['#3b82f6', '#22c55e', '#f97316', '#a855f7', '#ef4444', '#14b8a6'];

interface Task1ChartProps {
  chartType?: string;
  xLabels?: string[];
  series?: { name: string; values: number[] }[];
  pieData?: { name: string; value: number }[];
  columns?: string[];
  rows?: string[][];
  theme: string;
}

const Task1Chart: React.FC<Task1ChartProps> = ({ chartType, xLabels = [], series = [], pieData = [], columns = [], rows = [], theme }) => {
  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569';
  const gridColor = theme === 'dark' ? '#334155' : '#e2e8f0';

  const cartesianData = xLabels.map((label, i) => {
    const point: Record<string, any> = { name: label };
    series.forEach(s => { point[s.name] = s.values[i]; });
    return point;
  });

  if (chartType === 'pie' && pieData.length) {
    return (
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
              {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (chartType === 'table' && columns.length && rows.length) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className={`border-b-2 ${theme === 'dark' ? 'border-slate-600' : 'border-slate-300'}`}>
              {columns.map((c, i) => <th key={i} className="text-left py-2 px-3 font-bold">{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={`border-b ${theme === 'dark' ? 'border-slate-700' : 'border-slate-200'}`}>
                {row.map((cell, j) => <td key={j} className="py-2 px-3">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!cartesianData.length || !series.length) return null;

  if (chartType === 'bar') {
    return (
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={cartesianData}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
            <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
            <Tooltip />
            <Legend />
            {series.map((s, i) => <Bar key={s.name} dataKey={s.name} fill={COLORS[i % COLORS.length]} radius={[4, 4, 0, 0]} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={cartesianData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} />
          <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
          <Tooltip />
          <Legend />
          {series.map((s, i) => <Line key={s.name} type="monotone" dataKey={s.name} stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={{ r: 3 }} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default Task1Chart;
