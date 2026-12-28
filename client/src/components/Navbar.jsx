
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Sun, Moon, LogOut, Menu, X } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";
import NotificationCenter from "./admin/NotificationCenter";
import StudentUpdates from "./StudentUpdates";
import { useActiveSection } from "../hooks/useActiveSection";
import { HOME_SECTIONS } from "../data/homeSections";

function Navbar() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const activeSection = useActiveSection(pathname);

    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const { user, token, isAuthenticated, isAdmin, isStudent, logout } = useAuth();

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
                <Logo />
            </Link>

            {/* A new key after each login makes it announce itself again */}
            {isAdmin && <NotificationCenter key={token} />}
            {isStudent && <StudentUpdates key={token} />}

            <button
                type="button"
                className="theme-toggle nav-menu-toggle"
                onClick={() => setIsMenuOpen(open => !open)}
                aria-expanded={isMenuOpen}
                aria-controls="nav-links"
                aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            >
                {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <div
                id="nav-links"
                className={`nav-links ${isMenuOpen ? "is-open" : ""}`}
                onClick={event => {
                    if (event.target.closest("a")) setIsMenuOpen(false);
                }}
            >
                <Link
                    to="/"
                    className={
                        pathname === "/" && !activeSection ? "active" : ""
                    }
                >
                    Home
                </Link>

                {HOME_SECTIONS.map(({ id, label }) => (
                    <Link
                        key={id}
                        to={`/#${id}`}
                        className={activeSection === id ? "active" : ""}
                        aria-current={
                            activeSection === id ? "location" : undefined
                        }
                    >
                        {label}
                    </Link>
                ))}

                {isAuthenticated && (
                    <NavLink to="/issues">
                        Explore Issues
                    </NavLink>
                )}

                {isAuthenticated && !isAdmin && (
                    <>
                        <NavLink to="/my-reports">
                            My Reports
                        </NavLink>

                        <NavLink to="/report">
                            Report
                        </NavLink>
                    </>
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
