import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import { API } from "../config/api";
import { GOOGLE_CLIENT_ID } from "../config/google";
import { useAuth } from "../context/AuthContext";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
const COLLEGE_DOMAIN = "bmsce.ac.in";

// The widest button Google allows
const MAX_WIDTH = 400;

let loadingScript = null;

// Google's own script, loaded only on the pages that show the button
const loadGoogle = () => {
    loadingScript ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve(window.google.accounts.id);
        script.onerror = () => {
            script.remove();
            loadingScript = null;
            reject(new Error("Google could not be reached"));
        };

        document.head.append(script);
    });

    return loadingScript;
};

// "Sign in with Google" for college accounts. Someone new gets a student
// account straight away. text: "signin_with" or "signup_with"
function GoogleSignIn({ text = "signin_with", onError }) {
    const navigate = useNavigate();
    const { login } = useAuth();

    const button = useRef(null);
    const [status, setStatus] = useState("loading");

    // Google keeps calling the first function it was given
    const handleCredential = useRef(null);

    useEffect(() => {
        handleCredential.current = async ({ credential }) => {
            setStatus("signing-in");
            onError("");

            try {
                const { data } = await axios.post(`${API}/auth/google`, {
                    credential
                });

                login(data.user, data.token);
                navigate("/", { replace: true });
            } catch (error) {
                onError(
                    error.response?.data?.message ||
                    "Unable to sign in. Please check your connection and try again."
                );
                setStatus("ready");
            }
        };
    });

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return;

        let isMounted = true;

        loadGoogle()
            .then(google => {
                if (!isMounted) return;

                google.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: response => handleCredential.current(response),
                    // Offers college accounts first. The server does the
                    // real check.
                    hd: COLLEGE_DOMAIN
                });

                google.renderButton(button.current, {
                    text,
                    theme: "outline",
                    size: "large",
                    logo_alignment: "center",
                    width: Math.min(MAX_WIDTH, button.current.clientWidth)
                });

                setStatus("ready");
            })
            .catch(() => {
                if (isMounted) setStatus("failed");
            });

        return () => {
            isMounted = false;
        };
    }, [text]);

    // The form above still works when Google can not be reached
    if (!GOOGLE_CLIENT_ID || status === "failed") return null;

    return (
        <div className="google-sign-in">
            <p className="google-divider">or</p>

            <div
                ref={button}
                className="google-button"
                hidden={status === "signing-in"}
            />

            {status === "signing-in" && (
                <p className="google-status" role="status">
                    Signing you in...
                </p>
            )}

            <p className="google-note">
                Only @{COLLEGE_DOMAIN} accounts work. By continuing you agree
                to our <Link to="/guidelines">community guidelines</Link>.
            </p>
        </div>
    );
}

export default GoogleSignIn;
