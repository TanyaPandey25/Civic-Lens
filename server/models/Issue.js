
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

        // Account that submitted this report
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Issue", issueSchema);
