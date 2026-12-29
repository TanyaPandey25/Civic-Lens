
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const { DEPARTMENTS } = require("../config/departments");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: /^[^\s@]+@bmsce\.ac\.in$/
        },

        password: {
            type: String,
            // People who sign in with Google have no password here
            required() {
                return !this.googleId;
            },
            minlength: 8,
            select: false
        },

        // The account's own number at Google. It stays the same even when
        // the email address changes.
        googleId: {
            type: String,
            unique: true,
            sparse: true
        },

        // When this account first signed in with Google
        googleLinkedAt: Date,

        role: {
            type: String,
            enum: ["STUDENT", "ADMIN"],
            default: "STUDENT"
        },

        // Only for admins. Empty means a main admin.
        department: {
            type: String,
            enum: [null, ...DEPARTMENTS.map(department => department.id)],
            default: null
        },

        // Notifications newer than this are shown as new
        notificationsSeenAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Hash password before saving
userSchema.pre("save", async function () {
    if (!this.isModified("password") || !this.password) {
        return;
    }

    this.password = await bcrypt.hash(this.password, 12);
});

// Compare entered password with stored hash
userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
