import { useState } from "react";
import { Package, DollarSign, PackageX, ArrowUpRight } from "lucide-react";
import {
  BarChart,
  Bar,
  LabelList,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { num, usd } from "../hooks/data";
const palette = [
  "#345df5",
  "#15b8a5",
  "#8964ef",
  "#ffab42",
  "#f57082",
  "#64b5fc",
];
function Stat({ title, value, note, Icon, tone }) {
  return (
    <article className="panel stat">
      <div className={"symbol " + tone}>
        <Icon size={22} />
      </div>
      <div>{title}</div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}
export default function Overview({ data, onCategory, onRisk, onProduct }) {
  const [active, set] = useState(-1);
  const selection = data.distribution[active];
  const share = (v) =>
    data.totalValue ? ((100 * v) / data.totalValue).toFixed(1) + "%" : "0%";
  return (
    <>
      <section className="stats" aria-label="Inventory totals">
        <Stat
          title="Total SKUs"
          value={num(data.totalSKUs)}
          Icon={Package}
          tone="blue"
          note={
            num(data.totalUnits) +
            " units across " +
            data.distribution.length +
            " categories"
          }
        />
        <Stat
          title="Total inventory value"
          value={usd(data.totalValue)}
          Icon={DollarSign}
          tone="mint"
          note="At current selling prices · USD"
        />
        <Stat
          title="Out of stock"
          value={num(data.outOfStock)}
          Icon={PackageX}
          tone="pink"
          note={
            num(data.lowStock - data.outOfStock) +
            " more at or below reorder level"
          }
        />
      </section>
      <section className="charts" aria-label="Inventory analytics">
        <article className="panel chart">
          <div className="row">
            <h2>Restock priority</h2>
            <button className="link" onClick={onRisk}>
              View stock <ArrowUpRight size={15} />
            </button>
          </div>
          <p>10 products with the fewest units on hand</p>
          {data.priority.length ? (
            <div
              className="plot"
              role="group"
              aria-label="Lowest stock by product"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.priority}
                  layout="vertical"
                  margin={{ top: 0, right: 32, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="#e8ecf4"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    height={22}
                    fontSize={11}
                    stroke="#657187"
                  />
                  <YAxis
                    dataKey="productName"
                    type="category"
                    interval={0}
                    width={139}
                    tick={({ x, y, payload }) => (
                      <text
                        x={x}
                        y={y + 4}
                        fontSize={11}
                        textAnchor="end"
                        fill="#41516a"
                      >
                        {payload.value.length > 20
                          ? payload.value.slice(0, 18) + "…"
                          : payload.value}
                        <title>{payload.value}</title>
                      </text>
                    )}
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    stroke="#41516a"
                  />
                  <Tooltip
                    cursor={{ fill: "#f4f7ff" }}
                    formatter={(n) => [n, "Units"]}
                  />
                  <Bar
                    dataKey="stockQuantity"
                    isAnimationActive={false}
                    minPointSize={1}
                    barSize={12}
                    radius={[0, 4, 4, 0]}
                    onClick={(_, i) => onProduct(data.priority[i].sku)}
                    style={{ cursor: "pointer" }}
                  >
                    <LabelList
                      dataKey="stockQuantity"
                      position="right"
                      fill="#3d4d65"
                      fontSize={11}
                      offset={7}
                    />
                    {data.priority.map((p) => (
                      <Cell
                        key={p.sku}
                        fill={p.stockQuantity <= 3 ? "#ff8364" : "#476ef6"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p>No data found</p>
          )}
        </article>
        <article className="panel chart">
          <h2>Portfolio distribution</h2>
          <p>Inventory value by category</p>
          {data.totalValue > 0 ? (
            <div className="portfolio">
              <div className="donut">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.distribution}
                      nameKey="category"
                      dataKey="value"
                      innerRadius="71%"
                      outerRadius="97%"
                      paddingAngle={2}
                      stroke="none"
                      startAngle={90}
                      endAngle={-270}
                      isAnimationActive={false}
                      onMouseEnter={(_, i) => set(i)}
                      onMouseLeave={() => set(-1)}
                      onClick={(_, i) =>
                        onCategory(data.distribution[i].category)
                      }
                    >
                      {data.distribution.map((d, i) => (
                        <Cell
                          key={d.category}
                          fill={palette[i]}
                          opacity={selection && active !== i ? 0.4 : 1}
                          style={{ cursor: "pointer" }}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="center">
                  <b>{usd(selection?.value ?? data.totalValue, true)}</b>
                  <span>{selection?.category || "Total value"}</span>
                </div>
              </div>
              <div className="legend">
                {data.distribution.map((d, i) => (
                  <button
                    key={d.category}
                    title={usd(d.value)}
                    onClick={() => onCategory(d.category)}
                    onMouseEnter={() => set(i)}
                    onMouseLeave={() => set(-1)}
                    onFocus={() => set(i)}
                    onBlur={() => set(-1)}
                  >
                    <i style={{ background: palette[i] }} />
                    {d.category}
                    <b>{share(d.value)}</b>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p>No inventory value to display</p>
          )}
        </article>
      </section>
    </>
  );
}
