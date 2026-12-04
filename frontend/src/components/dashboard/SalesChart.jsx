import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip
} from "recharts";

function SalesChart({ data = [] }) {
    const formattedData = data.map((item) => ({
        ...item,
        label: item.period || item.sale_date || item.date || item.month,
        amount: Number(item.total_sales || item.total_amount || item.sales || 0)
    }));

    return (
        <div className="dashboard-panel">

            <div className="panel-header">
                <div>
                    <h3>Sales Performance</h3>
                    <p>Sales revenue over time</p>
                </div>
            </div>

            <div className="chart-container">

                {formattedData.length === 0 ? (
                    <div className="empty-state">
                        No sales data available yet.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={formattedData}>

                            <defs>
                                <linearGradient
                                    id="salesGradient"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="5%"
                                        stopColor="#2563eb"
                                        stopOpacity={0.3}
                                    />

                                    <stop
                                        offset="95%"
                                        stopColor="#2563eb"
                                        stopOpacity={0}
                                    />
                                </linearGradient>
                            </defs>

                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 12 }}
                            />

                            <YAxis
                                tick={{ fontSize: 12 }}
                            />

                            <Tooltip
                                formatter={(value) =>
                                    `KSh ${Number(value).toLocaleString("en-KE")}`
                                }
                            />

                            <Area
                                type="monotone"
                                dataKey="amount"
                                stroke="#2563eb"
                                fill="url(#salesGradient)"
                                strokeWidth={3}
                            />

                        </AreaChart>
                    </ResponsiveContainer>
                )}

            </div>

        </div>
    );
}

export default SalesChart;