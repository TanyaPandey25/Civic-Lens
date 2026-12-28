const mongoose = require("mongoose");

// Report photos are kept in the database because the hosting plan clears
// the server's own disk whenever it restarts.
const photoSchema = new mongoose.Schema(
    {
        data: {
            type: Buffer,
            required: true
        },

        contentType: {
            type: String,
            required: true
        },

        // Describes what the photo looks like, to recognise it when it is
        // uploaded again
        fingerprint: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Photo", photoSchema);
