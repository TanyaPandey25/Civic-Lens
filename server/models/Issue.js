
const mongoose = require("mongoose");

const issueSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        location: {
            type: String,
            required: true,
            trim: true
        },

        imageUrl: {
            type: String,
            default: ""
        },
        imageUrls: {
            type: [String],
            default: []
        },

        // Photos that may not show the problem, for management to check
        photoWarnings: {
            type: [{ _id: false, imageUrl: String, message: String }],
            default: []
        },

        category: {
            type: String,
            default: "General"
        },

        severity: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Low"
        },

        status: {
            type: String,
            enum: [
                "Reported",
                "Under Investigation",
                "Action Taken",
                "Resolved"
            ],
            default: "Reported"
        },

        // When management last changed the status
        statusChangedAt: {
            type: Date,
            default: null
        },

        // Students who said they have this problem too, without a report
        supporters: {
            type: [{
                _id: false,
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User"
                },
                at: Date
            }],
            default: []
        },

        // Account that submitted this report
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // The student ticked "someone could get hurt right now"
        markedDangerous: {
            type: Boolean,
            default: false
        },

        // Result of the text analysis. An older or missing version is
        // analysed again when the server starts.
        analysis: {
            version: Number,
            category: String,
            otherCategories: [String],
            severity: String,
            severityReason: String,
            isEmergency: Boolean
        },

        // Set when this report describes a problem that was already
        // reported. Points to the main issue it is counted under.
        duplicateOf: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Issue",
            default: null,
            index: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Issue", issueSchema);
