function StatCard({ title, value, description, icon: Icon, color }) {
    return (
        <div className="stat-card">

            <div className="stat-card-top">
                <div>
                    <p className="stat-title">{title}</p>
                    <h2>{value ?? "0"}</h2>
                </div>

                <div className={`stat-icon ${color}`}>
                    <Icon size={23} />
                </div>
            </div>

            <p className="stat-description">
                {description}
            </p>

        </div>
    );
}

export default StatCard;