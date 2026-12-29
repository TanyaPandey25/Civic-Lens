const { GOOGLE_CLIENT_ID } = require("../config/google");

const COLLEGE_DOMAIN = "bmsce.ac.in";

let googleClient = null;

// Loaded only when someone uses Google, so the server starts without it
const getGoogleClient = () => {
    const { OAuth2Client } = require("google-auth-library");

    googleClient ??= new OAuth2Client();

    return googleClient;
};

// The college account that Google vouches for, or null for any other account.
// "hd" is the organisation that owns the account. The email alone is not
// enough proof, because personal Google accounts can use other addresses.
const readCollegeAccount = ({ sub, name, email, email_verified, hd } = {}) => {
    const cleanEmail = String(email || "").trim().toLowerCase();

    const isCollegeAccount =
        hd === COLLEGE_DOMAIN &&
        email_verified === true &&
        cleanEmail.endsWith(`@${COLLEGE_DOMAIN}`);

    if (!isCollegeAccount || !sub) return null;

    return {
        googleId: sub,
        email: cleanEmail,
        name: String(name || "").trim() || cleanEmail.split("@")[0]
    };
};

// Checks Google's signature on the answer the browser sent. Throws when it is
// false, expired or meant for another website.
const verifyGoogleSignIn = async (credential) => {
    const ticket = await getGoogleClient().verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID
    });

    return readCollegeAccount(ticket.getPayload());
};

module.exports = { readCollegeAccount, verifyGoogleSignIn };
