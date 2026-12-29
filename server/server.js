
const dns = require("dns");
dns.setServers(["8.8.8.8"]);

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Issue = require("./models/Issue");

const {
    authenticateToken,
    requireAdmin,
    requireStudent
} = require("./middleware/authMiddleware");

const { reportLimit, supportLimit } = require("./middleware/rateLimits");

const authRoutes = require("./routes/authRoutes");

const {
    analyzeSavedReports,
    createReport,
    findMainIssue,
    getAllIssues,
    getImages,
    getIssueDetails,
    getLinkedReports,
    getStudentIssues,
    linkExistingDuplicates,
    separateReport,
    setSupport
} = require("./services/issueService");

const {
    getNotifications,
    getStudentUpdates,
    markNotificationsSeen
} = require("./services/notificationService");

const {
    createMonthlyReport,
    parseMonth
} = require("./services/monthlyReportService");

const {
    UnreadablePhotoError,
    deletePhotos,
    inspectPhotos,
    isSavedPhoto,
    savePhotos
} = require("./services/photoService");

const Photo = require("./models/Photo");
const { analyzeIssue } = require("./nlp/analyzeIssue");
const { CATEGORIES, DEPARTMENTS } = require("./config/departments");
const {
    hasOffensiveWords,
    maskOffensiveWords
} = require("./moderation/offensiveWords");

const app = express();
const PORT = process.env.PORT || 5000;

const OFFENSIVE_TEXT_MESSAGE =
    "Some words here go against our community guidelines. Please reword " +
    "it and send it again. If you are repeating what someone else said, " +
    "just say that they used abusive words.";

// Photos from before they were kept in the database
const uploadDir = path.join(__dirname, "uploads");

// Multer configuration
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 4
    },
    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error("Only JPG, PNG and WEBP images are allowed.")
            );
        }

        callback(null, true);
    }
});

// The hosting service passes requests on, so the visitor's own address is in
// a header it adds
app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Serve uploaded images
app.use("/uploads", express.static(uploadDir));

// Remove an image from the uploads folder
const removeUploadedFile = (imageUrl) => {
    const filename = path.basename(imageUrl);
    const filePath = path.join(uploadDir, filename);

    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }
};

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "CivicLens backend is running"
    });
});

// READ: A report photo
app.get("/api/photos/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const photo = mongoose.isValidObjectId(id)
            ? await Photo.findById(id)
            : null;

        if (!photo) {
            return res.status(404).json({
                success: false,
                message: "Photo not found"
            });
        }

        // A saved photo never changes, so browsers can keep it
        return res
            .set("Cache-Control", "public, max-age=31536000, immutable")
            .set("X-Content-Type-Options", "nosniff")
            .type(photo.contentType)
            .send(photo.data);

    } catch (error) {
        console.error("Fetch photo error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch the photo"
        });
    }
});

// READ: Departments and the categories they look after
app.get("/api/departments", (req, res) => {
    res.json({
        success: true,
        departments: DEPARTMENTS
    });
});

// READ: Issues waiting for management. Admin only
app.get(
    "/api/notifications",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            return res.json({
                success: true,
                ...await getNotifications(req.user)
            });

        } catch (error) {
            console.error("Fetch notifications error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch notifications"
            });
        }
    }
);

// READ: Status changes on the logged-in student's issues
app.get(
    "/api/my-updates",
    authenticateToken,
    requireStudent,
    async (req, res) => {
        try {
            return res.json({
                success: true,
                updates: await getStudentUpdates(req.user)
            });

        } catch (error) {
            console.error("Fetch updates error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch your updates"
            });
        }
    }
);

// UPDATE: Remember that this person has seen their current notifications
app.post(
    "/api/notifications/seen",
    authenticateToken,
    async (req, res) => {
        try {
            await markNotificationsSeen(req.user.id);

            return res.json({ success: true });

        } catch (error) {
            console.error("Mark notifications error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to update notifications"
            });
        }
    }
);

// CREATE: Submit a new campus issue
// Logged-in students and admins can submit reports
app.post(
    "/api/reports",
    authenticateToken,
    reportLimit,
    (req, res, next) => {
        upload.array("images", 4)(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            next();
        });
    },
    async (req, res) => {
        let savedPhotos = [];

        const uploadedFiles = req.files || [];

        try {
            const {
                description,
                location
            } = req.body;

            if (
                typeof description !== "string" ||
                !description.trim() ||
                typeof location !== "string" ||
                !location.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Description and location are required"
                });
            }

            if (uploadedFiles.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Add at least one photo of the problem"
                });
            }

            const markedDangerous = req.body.markedDangerous === "true";

            // An emergency is never held up. Offensive words are hidden and
            // offensive photos are left out instead.
            const isUrgent =
                markedDangerous ||
                (await analyzeIssue(description)).isEmergency;

            const isOffensive =
                hasOffensiveWords(description) || hasOffensiveWords(location);

            if (isOffensive && !isUrgent) {
                return res.status(400).json({
                    success: false,
                    message: OFFENSIVE_TEXT_MESSAGE
                });
            }

            const cleanedDescription = maskOffensiveWords(description.trim());

            const checkedPhotos = await inspectPhotos(
                uploadedFiles,
                cleanedDescription
            );

            const photos = checkedPhotos.filter(photo => !photo.isOffensive);
            const refusedCount = checkedPhotos.length - photos.length;

            if (refusedCount > 0 && !isUrgent) {
                return res.status(400).json({
                    success: false,
                    message: "Please remove the marked photos.",
                    photoWarnings: checkedPhotos.map(photo => photo.warning),
                    refusedPhotos: checkedPhotos.map(
                        photo => photo.isOffensive
                    )
                });
            }

            // Ask the student to look again before accepting a doubtful photo
            const needsConfirmation =
                photos.some(photo => photo.warning) &&
                req.body.photosConfirmed !== "true" &&
                !isUrgent;

            if (needsConfirmation) {
                return res.status(422).json({
                    success: false,
                    message: "Please check your photos before submitting.",
                    photoWarnings: photos.map(photo => photo.warning)
                });
            }

            if (photos.length > 0) savedPhotos = await savePhotos(photos);

            const { issue, isMerged } = await createReport({
                description: cleanedDescription,
                location: maskOffensiveWords(location.trim()),
                imageUrls: savedPhotos,
                photoWarnings: photos.flatMap(({ warning }, index) =>
                    warning
                        ? [{ imageUrl: savedPhotos[index], message: warning }]
                        : []
                ),
                markedDangerous,
                createdBy: req.user.id
            });

            savedPhotos = [];

            const message = isMerged
                ? "This problem was already reported, so we added your report to the same issue."
                : "Report submitted and saved successfully";

            return res.status(201).json({
                success: true,
                message: refusedCount > 0
                    ? `${message.replace(/\.$/, "")}. A photo that may break the community guidelines was left out.`
                    : message,
                isMerged,
                report: issue
            });

        } catch (error) {
            if (error instanceof UnreadablePhotoError) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            console.error("Create issue error:", error.message);

            await deletePhotos(savedPhotos).catch(() => {});

            return res.status(500).json({
                success: false,
                message: "Failed to save the report"
            });
        }
    }
);

// READ: Issues the logged-in user reported or supports
app.get(
    "/api/my-reports",
    authenticateToken,
    async (req, res) => {
        try {
            const myReports = await getStudentIssues(req.user.id);

            return res.json({
                success: true,
                count: myReports.length,
                reports: myReports
            });

        } catch (error) {
            console.error("Fetch my reports error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch your reports"
            });
        }
    }
);

// READ: Get all issues
app.get("/api/issues", async (req, res) => {
    try {
        const issues = await getAllIssues();

        return res.json({
            success: true,
            issues
        });

    } catch (error) {
        console.error("Fetch issues error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch issues"
        });
    }
});

// READ: Get one issue by ID
app.get("/api/issues/:id", async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID"
            });
        }

        const issue = await getIssueDetails(id);

        if (!issue) {
            return res.status(404).json({
                success: false,
                message: "Issue not found"
            });
        }

        return res.json({
            success: true,
            issue
        });

    } catch (error) {
        console.error("Fetch issue error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch issue"
        });
    }
});

// UPDATE: Admin only
app.patch(
    "/api/issues/:id",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid issue ID"
                });
            }

            const allowedFields = [
                "title",
                "description",
                "location",
                "category",
                "status"
            ];

            const updates = {};

            for (const field of allowedFields) {
                if (req.body[field] !== undefined) {
                    updates[field] = req.body[field];
                }
            }

            if (updates.category && !CATEGORIES.includes(updates.category)) {
                return res.status(400).json({
                    success: false,
                    message: "Unknown category"
                });
            }

            if (
                [updates.title, updates.description, updates.location]
                    .some(text => hasOffensiveWords(text))
            ) {
                return res.status(400).json({
                    success: false,
                    message: OFFENSIVE_TEXT_MESSAGE
                });
            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No valid fields provided for update"
                });
            }

            const mainIssue = await findMainIssue(id);

            if (!mainIssue) {
                return res.status(404).json({
                    success: false,
                    message: "Issue not found"
                });
            }

            mainIssue.set(updates);

            // Lets the students involved know that something changed
            if (mainIssue.isModified("status")) {
                mainIssue.statusChangedAt = new Date();
            }

            await mainIssue.save();

            const issue = await getIssueDetails(id);

            return res.json({
                success: true,
                message: "Issue updated successfully",
                issue
            });

        } catch (error) {
            console.error("Update issue error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to update issue"
            });
        }
    }
);

// SEPARATE: Admin only. Undo a merge that joined two different problems
app.post(
    "/api/issues/:id/separate",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid issue ID"
                });
            }

            const report = await separateReport(id);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: "This report is not merged with another issue"
                });
            }

            return res.json({
                success: true,
                message: "The report is now a separate issue"
            });

        } catch (error) {
            console.error("Separate report error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to separate the report"
            });
        }
    }
);

// UPDATE: "I have this problem too", and taking that back. Students only
const handleSupport = (isSupporting) => async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid issue ID"
            });
        }

        const issue = await setSupport(id, req.user.id, isSupporting);

        if (!issue) {
            return res.status(409).json({
                success: false,
                message: "This issue has already been resolved or removed."
            });
        }

        return res.json({ success: true, issue });

    } catch (error) {
        console.error("Support issue error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Your answer could not be saved. Please try again."
        });
    }
};

app.route("/api/issues/:id/support")
    .all(authenticateToken, requireStudent, supportLimit)
    .post(handleSupport(true))
    .delete(handleSupport(false));

// DELETE: Admin only. Also deletes the reports merged into the issue
app.delete(
    "/api/issues/:id",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            const { id } = req.params;

            if (!mongoose.isValidObjectId(id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid issue ID"
                });
            }

            const issue = await findMainIssue(id);

            if (!issue) {
                return res.status(404).json({
                    success: false,
                    message: "Issue not found"
                });
            }

            const reports = [
                issue,
                ...await getLinkedReports(issue._id)
            ];

            await Issue.deleteMany({
                _id: { $in: reports.map(report => report._id) }
            });

            const imageUrls = reports.flatMap(getImages);

            await deletePhotos(imageUrls);

            imageUrls
                .filter(imageUrl => !isSavedPhoto(imageUrl))
                .forEach(removeUploadedFile);

            return res.json({
                success: true,
                message: "Issue deleted successfully"
            });

        } catch (error) {
            console.error("Delete issue error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to delete issue"
            });
        }
    }
);

// READ: The report of one month in Excel, made from the current data
app.get(
    "/api/monthly-report",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            const month = parseMonth(req.query.month);

            if (!month) {
                return res.status(400).json({
                    success: false,
                    message: "Please choose a month."
                });
            }

            // Loaded only when needed, to keep the server's memory use low
            const { createWorkbook } = require("./services/monthlyReportExcel");
            const file = await createWorkbook(
                createMonthlyReport(await getAllIssues(), month)
            );

            return res
                .set({
                    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    "Content-Disposition": `attachment; filename="Campus issues ${month.name}.xlsx"`,
                    "Cache-Control": "no-store"
                })
                .send(file);

        } catch (error) {
            console.error("Monthly report error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Failed to make the report"
            });
        }
    }
);

// Handle unexpected server errors
app.use((error, req, res, next) => {
    console.error("Server error:", error.message);

    res.status(500).json({
        success: false,
        message: "An unexpected server error occurred"
    });
});

// Bring reports saved by earlier versions up to date
async function prepareSavedReports() {
    try {
        await analyzeSavedReports();

        const linkedCount = await linkExistingDuplicates();

        if (linkedCount > 0) {
            console.log(`Merged ${linkedCount} duplicate report(s)`);
        }
    } catch (error) {
        console.error("Could not process saved reports:", error.message);
    }
}

// Connect to MongoDB, then start the API server
async function startServer() {
    try {
        const mongoUri = process.env.MONGODB_URI;

        if (!mongoUri || !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
            throw new Error(
                "MONGODB_URI is missing or invalid. Check server/.env."
            );
        }

        await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("Connected to MongoDB successfully");


        app.listen(PORT, () => {
            console.log(`CivicLens backend running on port ${PORT}`);
        });

        // The API is already available while older reports are processed
        prepareSavedReports();

    } catch (error) {
        console.error("\nMongoDB connection failed:", error.message);

        if (error.reason && error.reason.servers) {
            for (const [address, server] of error.reason.servers) {
                console.error("\nServer:", address);
                console.error("State:", server.type);
                console.error(
                    "Cause:",
                    server.error?.message || "No underlying error reported"
                );
            }
        } else if (error.cause) {
            console.error("Underlying cause:", error.cause.message);
        }

        process.exit(1);
    }
}

startServer();
