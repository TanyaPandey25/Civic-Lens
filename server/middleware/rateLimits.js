// Slows down password guessing and spam. The counts are kept in memory, so
// they start again whenever the server restarts.
const { ipKeyGenerator, rateLimit } = require("express-rate-limit");

const MINUTE = 60 * 1000;

const createLimit = ({ minutes, limit, message, ...options }) =>
    rateLimit({
        windowMs: minutes * MINUTE,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        ...options,
        handler: (req, res) => {
            const waitMinutes = Math.max(
                1,
                Math.ceil((req.rateLimit.resetTime - Date.now()) / MINUTE)
            );

            res.status(429).json({
                success: false,
                message: `${message} Please try again in ${waitMinutes} ${
                    waitMinutes === 1 ? "minute" : "minutes"
                }.`
            });
        }
    });

const byAccount = (req) => req.user.id;

const getEmail = (req) => String(req.body?.email || "").trim().toLowerCase();

const createLoginLimit = (limit, keyGenerator) =>
    createLimit({
        minutes: 15,
        limit,
        message: "Too many failed login attempts.",
        skipSuccessfulRequests: true,
        keyGenerator
    });

// Wrong passwords are counted for one email from one place, so a whole class
// on the same college WiFi is never locked out together. The higher limit
// stops guesses for one email that come from many places.
const loginLimit = [
    createLoginLimit(5, req => `${getEmail(req)} ${ipKeyGenerator(req.ip)}`),
    createLoginLimit(25, getEmail)
];

const googleLimit = createLimit({
    minutes: 15,
    limit: 60,
    message: "Too many failed Google sign-ins from this network.",
    skipSuccessfulRequests: true
});

const registerLimit = createLimit({
    minutes: 60,
    limit: 60,
    message: "Too many new accounts from this network."
});

const reportLimit = createLimit({
    minutes: 15,
    limit: 20,
    message: "You have sent a lot of reports.",
    keyGenerator: byAccount
});

const supportLimit = createLimit({
    minutes: 15,
    limit: 40,
    message: "You are doing that too often.",
    keyGenerator: byAccount
});

module.exports = {
    googleLimit,
    loginLimit,
    registerLimit,
    reportLimit,
    supportLimit
};
