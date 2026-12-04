function RecentSales({ sales = [] }) {
    return (
        <div className="dashboard-panel">

            <div className="panel-header">
                <div>
                    <h3>Recent Sales</h3>
                    <p>Latest recorded transactions</p>
                </div>
            </div>

            {sales.length === 0 ? (
                <div className="empty-state">
                    No sales transactions available.
                </div>
            ) : (
                <div className="table-responsive">

                    <table className="dashboard-table">

                        <thead>
                            <tr>
                                <th>Receipt</th>
                                <th>Cashier</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {sales.map((sale) => (
                                <tr key={sale.sale_id}>

                                    <td>
                                        {sale.receipt_number}
                                    </td>

                                    <td>
                                        {sale.full_name || sale.cashier_name || "Unknown"}
                                    </td>

                                    <td>
                                        KSh {Number(
                                            sale.total_amount || 0
                                        ).toLocaleString("en-KE")}
                                    </td>

                                    <td>
                                        <span className={`status-badge ${sale.status}`}>
                                            {sale.status}
                                        </span>
                                    </td>

                                </tr>
                            ))}
                        </tbody>

                    </table>

                </div>
            )}

        </div>
    );
}

export default RecentSales;