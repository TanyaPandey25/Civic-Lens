
import { useEffect } from "react";
import {
    BrowserRouter,
    Routes,
    Route,
    useLocation
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import ReportIssue from "./pages/ReportIssue";
import BrowseIssues from "./pages/BrowseIssues";
import IssueDetails from "./pages/IssueDetails";
import MyReports from "./pages/MyReports";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Guidelines from "./pages/Guidelines";
import NotFound from "./pages/NotFound";


import { AuthProvider } from "./context/AuthContext";

// Scrolls to the section named in the URL hash, or to the top of the page.
// location.key changes on every navigation, so choosing the same section
// again scrolls back to it.
function ScrollManager() {
    const { pathname, hash, key } = useLocation();

    useEffect(() => {
        const section = hash && document.getElementById(hash.slice(1));

        if (section) {
            section.scrollIntoView();
        } else {
            window.scrollTo(0, 0);
        }
    }, [pathname, hash, key]);

    return null;
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <ScrollManager />

                <Navbar />

                <Routes>
                    <Route path="/" element={<Home />} />

                    <Route
                        path="/report"
                        element={
                            <ProtectedRoute allowedRole="STUDENT">
                                <ReportIssue />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/my-reports"
                        element={
                            <ProtectedRoute allowedRole="STUDENT">
                                <MyReports />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="/issues" element={<BrowseIssues />} />

                    <Route
                        path="/issues/:id"
                        element={<IssueDetails />}
                    />

                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/guidelines" element={<Guidelines />} />


                    <Route path="*" element={<NotFound />} />
                </Routes>

                <Footer />
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
