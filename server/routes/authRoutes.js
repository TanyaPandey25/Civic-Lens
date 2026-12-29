
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { findDepartment } = require("../config/departments");
const { GOOGLE_CLIENT_ID } = require("../config/google");
const {
    googleLimit,
    loginLimit,
    registerLimit
} = require("../middleware/rateLimits");
const { verifyGoogleSignIn } = require("../services/googleService");
const { hasOffensiveWords } = require("../moderation/offensiveWords");

const router = express.Router();

const COLLEGE_EMAIL_REGEX = /^[^\s@]+@bmsce\.ac\.in$/i;

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        {
            userId: user._id.toString()
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1d"
        }
    );
};

// Account details the website needs after logging in
const formatUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: findDepartment(user.department)
});

// REGISTER STUDENT
router.post("/register", registerLimit, async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide your name, email and password."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanName) {
            return res.status(400).json({
                success: false,
                message: "Name is required."
            });
        }

        if (hasOffensiveWords(cleanName, { isName: true })) {
            return res.status(400).json({
                success: false,
                message: "Please enter your real name, without offensive words."
            });
        }

        if (!COLLEGE_EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please use your BMSCE college email address."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const existingUser = await User.findOne({
            email: cleanEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        // Public registration always creates a STUDENT
        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password,
            role: "STUDENT"
        });

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "Student account created successfully.",
            token,
            user: formatUser(user)
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create account."
        });
    }
});

// LOGIN STUDENT OR ADMIN
router.post("/login", loginLimit, async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide your email and password."
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (!COLLEGE_EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please use your BMSCE college email address."
            });
        }

        // Password is excluded by default in the User model
        const user = await User.findOne({
            email: cleanEmail
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (!user.password) {
            return res.status(401).json({
                success: false,
                message: "This account uses Google. Please use the Sign in with Google button."
            });
        }

        const isPasswordValid =
            await user.comparePassword(password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = generateToken(user);

        return res.json({
            success: true,
            message: "Login successful.",
            token,
            user: formatUser(user)
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });
    }
});

// The account of someone whom Google has identified. Makes a student account
// the first time. Returns null when the address already belongs to another
// Google account.
const findGoogleUser = async ({ googleId, email, name }) => {
    const knownUser = await User.findOne({ googleId });

    if (knownUser) return knownUser;

    // Login passes count whole seconds
    const googleLinkedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
        try {
            return await User.create({
                name, email, googleId, googleLinkedAt, role: "STUDENT"
            });
        } catch (error) {
            // A second click arrived while the first was making the account
            if (error.code === 11000) return User.findOne({ googleId });

            throw error;
        }
    }

    if (user.googleId) return user.googleId === googleId ? user : null;

    user.googleId = googleId;
    user.googleLinkedAt = googleLinkedAt;

    // Sign-up never checked who owned the address, so a stranger may have
    // chosen this password. Admin passwords are set by the college.
    if (user.role === "STUDENT") user.password = undefined;

    return user.save();
};

// SIGN IN WITH A COLLEGE GOOGLE ACCOUNT
router.post("/google", googleLimit, async (req, res) => {
    try {
        const { credential } = req.body || {};

        if (!GOOGLE_CLIENT_ID) {
            return res.status(503).json({
                success: false,
                message: "Signing in with Google is not available yet."
            });
        }

        if (typeof credential !== "string") {
            return res.status(400).json({
                success: false,
                message: "Google sign-in failed. Please try again."
            });
        }

        let account;

        try {
            account = await verifyGoogleSignIn(credential);
        } catch (error) {
            // The rest of the message can hold the person's details
            console.error(
                "Google sign-in refused:",
                error.message.split(":")[0]
            );

            return res.status(401).json({
                success: false,
                message: "Google sign-in failed. Please try again."
            });
        }

        if (!account) {
            return res.status(403).json({
                success: false,
                message: "Please choose your college Google account, which ends in @bmsce.ac.in."
            });
        }

        const user = await findGoogleUser(account);

        if (!user) {
            return res.status(409).json({
                success: false,
                message: "This email is linked to a different Google account. Please contact an administrator."
            });
        }

        return res.json({
            success: true,
            message: "Login successful.",
            token: generateToken(user),
            user: formatUser(user)
        });

    } catch (error) {
        console.error("Google login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed. Please try again."
        });
    }
});

module.exports = router;
