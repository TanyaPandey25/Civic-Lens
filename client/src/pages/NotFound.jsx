import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

function NotFound() {
    return (
        <main className="details-page">
            <div className="directory-empty">
                <h2>Page not found.</h2>

                <p>
                    The address may be mistyped, or the page may
                    have been removed.
                </p>

                <Link to="/" className="primary-button">
                    <ArrowLeft size={15} />
                    Back to home
                </Link>
            </div>
        </main>
    );
}

export default NotFound;
