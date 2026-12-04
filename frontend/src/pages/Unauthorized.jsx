
import { Link } from "react-router-dom";
import { ShieldAlert, ArrowLeft } from "lucide-react";

import "../styles/unauthorized.css";


function Unauthorized() {
    return (
        <div className="unauthorized-page">
            <div className="unauthorized-card">

                <div className="unauthorized-icon">
                    <ShieldAlert size={48} />
                </div>

                <h1>Access Denied</h1>

                <h2>You don't have permission to access this page.</h2>

                <p>
                    Your account role does not have the required
                    permissions to view this resource.
                    Contact your system administrator if you
                    believe this is a mistake.
                </p>

                <Link
                    to="/dashboard"
                    className="unauthorized-button"
                >
                    <ArrowLeft size={18} />
                    Return to Dashboard
                </Link>

            </div>
        </div>
    );
}

export default Unauthorized;
