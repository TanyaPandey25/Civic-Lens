
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Sun, Moon, LogOut } from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Navbar() {
    const navigate = useNavigate();

    const { user, isAuthenticated, isAdmin, logout } = useAuth();

    const [theme, setTheme] = useState(
        () => localStorage.getItem("civiclens-theme") || "light"
    );

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("civiclens-theme", theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(current =>
            current === "dark" ? "light" : "dark"
        );
    };

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <nav className="navbar">
            <Link to="/" className="logo">
                <span className="logo-mark">
                    <svg
                        viewBox="0 0 24 24"
                        width="19"
                        height="19"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                    >
                        <path
                            d="M4 8L12 3L20 8L12 13L4 8Z"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M4 12L12 17L20 12"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M4 16L12 21L20 16"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </span>
                CivicLens
            </Link>

            <div className="nav-links">
                <NavLink to="/" end>
                    Home
                </NavLink>

                {isAuthenticated && (
                    <NavLink to="/issues">
                        Explore Issues
                    </NavLink>
                )}

                {isAuthenticated && !isAdmin && (
                    <NavLink to="/report">
                        Report
                    </NavLink>
                )}

                {!isAuthenticated && (
                    <>
                        <NavLink to="/login">
                            Login
                        </NavLink>

                        <NavLink to="/register">
                            Register
                        </NavLink>
                    </>
                )}

                {isAuthenticated && (
                    <button
                        type="button"
                        className="theme-toggle"
                        onClick={handleLogout}
                        title={`Logout ${user?.name || ""}`}
                        aria-label="Logout"
                    >
                        <LogOut size={17} />
                    </button>
                )}

                <button
                    type="button"
                    className="theme-toggle"
                    onClick={toggleTheme}
                    aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                    title="Toggle appearance"
                >
                    {theme === "dark"
                        ? <Sun size={17} />
                        : <Moon size={17} />
                    }
                </button>
            </div>
        </nav>
    );
}

export default Navbar;
