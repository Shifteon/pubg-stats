import React from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  TooltipContentProps
} from "recharts";

export type RechartsValueType = number | string | readonly (number | string)[];
export type RechartsNameType = number | string;
export type RadarTooltipProps = TooltipContentProps<RechartsValueType, RechartsNameType>;

export interface RadarSeries {
  key: string;
  color: string;
  name: string;
  opacity?: number;
  dashed?: boolean;
  strokeWidth?: number;
}

export interface RadarDataPoint {
  subject: string;
  fullMark: number;
  sublabel?: string;
  sublabelColor?: string;
  [key: string]: number | string | undefined; // Allow dynamic player keys
}

interface StatRadarChartProps {
  data: RadarDataPoint[];
  series: RadarSeries[];
  tooltipContent?: (props: RadarTooltipProps) => React.JSX.Element | null;
  domain?: [number, number];
}

interface AngleTickProps {
  x?: number | string;
  y?: number | string;
  textAnchor?: string;
  payload?: { value?: string };
}

export default function StatRadarChart({ data, series, tooltipContent, domain = [0, 100] }: StatRadarChartProps) {
  const hasSublabels = data.some((d) => Boolean(d.sublabel));

  const renderAngleTick = (props: AngleTickProps) => {
    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const label = props.payload?.value ?? "";
    const point = data.find((d) => d.subject === label);
    const anchor = (props.textAnchor as "start" | "middle" | "end" | undefined) ?? "middle";

    return (
      <text
        x={x}
        y={y}
        textAnchor={anchor}
        fill="hsl(var(--heroui-foreground))"
        fontSize={12}
        fontWeight={500}
      >
        <tspan x={x} dy={point?.sublabel ? -4 : 0}>
          {label}
        </tspan>
        {point?.sublabel && (
          <tspan
            x={x}
            dy={15}
            fontSize={11}
            fill={point.sublabelColor ?? "hsl(var(--heroui-default-500))"}
          >
            {point.sublabel}
          </tspan>
        )}
      </text>
    );
  };

  return (
    <div className="w-full h-full min-h-[320px] flex-1 flex justify-center items-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart
          cx="50%"
          cy="50%"
          outerRadius={hasSublabels ? "76%" : "80%"}
          margin={hasSublabels ? { top: 16, right: 44, bottom: 16, left: 44 } : undefined}
          data={data}
        >
          <PolarGrid stroke="hsl(var(--heroui-default-200))" />
          <PolarAngleAxis
            dataKey="subject"
            tick={renderAngleTick}
          />
          <PolarRadiusAxis
            angle={30}
            domain={domain}
            tick={false}
            axisLine={false}
          />
          {series.map((s) => (
            <Radar
              key={s.key}
              name={s.name}
              dataKey={s.key}
              stroke={s.color}
              strokeWidth={s.strokeWidth ?? 3}
              strokeDasharray={s.dashed ? "4 4" : undefined}
              fill={s.color}
              fillOpacity={s.opacity ?? 0.3}
            />
          ))}
          <Tooltip content={tooltipContent} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}