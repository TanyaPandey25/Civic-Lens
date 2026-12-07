
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
    Upload,
    Image as ImageIcon,
    X,
    ArrowRight,
    CheckCircle2
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const buildings = [
    "PJ Block",
    "PG Block",
    "Science Block",
    "Mechanical Block",
    "APS Block"
];

const floors = Array.from({ length: 7 }, (_, index) =>
    String(index + 1)
);

const MAX_IMAGES = 4;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

function ReportIssue() {
    const { token } = useAuth();

    const [description, setDescription] = useState("");
    const [building, setBuilding] = useState("");
    const [floor, setFloor] = useState("");
    const [classroom, setClassroom] = useState("");

    const [images, setImages] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [isDragging, setIsDragging] = useState(false);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");
    const [submitting, setSubmitting] = useState(false);

    const classrooms = floor
        ? Array.from({ length: 8 }, (_, index) =>
            `CR-${floor}0${index + 1}`
        )
        : [];

    // Generate preview URLs whenever the selected images change.
    useEffect(() => {
        const urls = images.map(image =>
            URL.createObjectURL(image)
        );

        setPreviewUrls(urls);

        return () => {
            urls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [images]);

    const handleBuildingChange = (event) => {
        setBuilding(event.target.value);
        setFloor("");
        setClassroom("");
        setMessage("");
    };

    const handleFloorChange = (event) => {
        setFloor(event.target.value);
        setClassroom("");
        setMessage("");
    };

    // Validate and add multiple images.
    const handleImages = (files) => {
        const selectedFiles = Array.from(files);

        if (selectedFiles.length === 0) return;

        if (images.length + selectedFiles.length > MAX_IMAGES) {
            setMessageType("error");
            setMessage(
                `You can upload a maximum of ${MAX_IMAGES} images per report. You already have ${images.length} selected.`
            );
            return;
        }

        for (const file of selectedFiles) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                setMessageType("error");
                setMessage(
                    `${file.name}: Only JPG, PNG and WEBP images are allowed.`
                );
                return;
            }

            if (file.size > MAX_IMAGE_SIZE) {
                setMessageType("error");
                setMessage(
                    `${file.name}: Image size must not exceed 5 MB.`
                );
                return;
            }
        }

        setImages(previousImages => [
            ...previousImages,
            ...selectedFiles
        ]);

        setMessage("");
    };

    // Handle images selected through the file browser.
    const handleImageChange = (event) => {
        handleImages(event.target.files);
        event.target.value = "";
    };

    // Allow files to be dragged into the upload area.
    const handleDragOver = (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setIsDragging(true);
    };

    const handleDragLeave = (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsDragging(false);
        }
    };

    const handleDrop = (event) => {
        event.preventDefault();
        setIsDragging(false);
        handleImages(event.dataTransfer.files);
    };

    // Remove one image without affecting the others.
    const removeImage = (indexToRemove) => {
        setImages(previousImages =>
            previousImages.filter(
                (_, index) => index !== indexToRemove
            )
        );

        setMessage("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!token) {
            setMessageType("error");
            setMessage("Your session has expired. Please log in again.");
            return;
        }

        try {
            setSubmitting(true);
            setMessage("");

            const location =
                `${building}, Floor ${floor}, ${classroom}`;

            const formData = new FormData();

            formData.append("description", description);
            formData.append("location", location);

            images.forEach(image => {
                formData.append("images", image);
            });

            const response = await axios.post(
                `${API}/reports`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setMessage(
                response.data.message || "Your report has been submitted."
            );
            setMessageType("success");

            setDescription("");
            setBuilding("");
            setFloor("");
            setClassroom("");
            setImages([]);

            const input = document.getElementById("issue-image");
            if (input) input.value = "";

        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to submit report. Please try again."
            );

            setMessageType("error");

        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="report-page">

            <div className="report-layout">

                <aside className="report-aside">

                    <p className="eyebrow">
                        YOUR VOICE MATTERS
                    </p>

                    <h1>
                        Every improvement
                        starts with
                        <span> being heard.</span>
                    </h1>

                    <p>
                        Notice something that needs attention?
                        Tell us what happened. We'll make sure
                        there's a record of it.
                    </p>

                    <div className="report-aside-note">
                        <CheckCircle2 size={18} />

                        <span>
                            You don't need to know which
                            department handles the problem.
                        </span>
                    </div>

                </aside>

                <section className="report-form-section">

                    <p className="eyebrow">
                        NEW CAMPUS REPORT
                    </p>

                    <h2>What happened?</h2>

                    <p className="form-intro">
                        Share a few details so the issue
                        can be understood and tracked.
                    </p>

                    <form onSubmit={handleSubmit}>

                        <label htmlFor="issue-description">
                            Describe the issue
                        </label>

                        <textarea
                            id="issue-description"
                            value={description}
                            onChange={event =>
                                setDescription(event.target.value)
                            }
                            placeholder="Tell us what happened..."
                            required
                            minLength={5}
                        />

                        <label htmlFor="issue-building">
                            Select building
                        </label>

                        <select
                            id="issue-building"
                            value={building}
                            onChange={handleBuildingChange}
                            required
                        >
                            <option value="">
                                Choose a building
                            </option>

                            {buildings.map(item => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>

                        <label htmlFor="issue-floor">
                            Select floor
                        </label>

                        <select
                            id="issue-floor"
                            value={floor}
                            onChange={handleFloorChange}
                            disabled={!building}
                            required
                        >
                            <option value="">
                                {building
                                    ? "Choose a floor"
                                    : "Select a building first"
                                }
                            </option>

                            {floors.map(item => (
                                <option key={item} value={item}>
                                    Floor {item}
                                </option>
                            ))}
                        </select>

                        <label htmlFor="issue-classroom">
                            Select classroom
                        </label>

                        <select
                            id="issue-classroom"
                            value={classroom}
                            onChange={event =>
                                setClassroom(event.target.value)
                            }
                            disabled={!floor}
                            required
                        >
                            <option value="">
                                {floor
                                    ? "Choose a classroom"
                                    : "Select a floor first"
                                }
                            </option>

                            {classrooms.map(item => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>

                        <label htmlFor="issue-image">
                            Photographs
                            <span className="optional-text">
                                {" "}(Optional)
                            </span>
                        </label>

                        <div className="image-upload-section">

                            <label
                                htmlFor="issue-image"
                                className={`image-upload-box ${
                                    isDragging ? "dragging" : ""
                                }`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <Upload size={23} />

                                <strong>
                                    {isDragging
                                        ? "Drop your photographs here"
                                        : images.length > 0
                                            ? "Choose or drag more photographs"
                                            : "Choose or drag photographs here"
                                    }
                                </strong>

                                <span>
                                    JPG, PNG or WEBP · Maximum 5 MB each
                                </span>

                                <span>
                                    {images.length} / {MAX_IMAGES} images selected
                                </span>
                            </label>

                            <input
                                id="issue-image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleImageChange}
                                multiple
                                hidden
                            />

                            {images.length > 0 && (
                                <div className="image-preview">

                                    <div className="preview-heading">
                                        <span>
                                            <ImageIcon size={14} />
                                            Image previews ({images.length})
                                        </span>
                                    </div>

                                    <div className="image-preview-grid">

                                        {images.map((image, index) => (
                                            <div
                                                className="image-preview-item"
                                                key={`${image.name}-${index}`}
                                            >
                                                {previewUrls[index] && (
                                                    <img
                                                        src={previewUrls[index]}
                                                        alt={`Preview ${index + 1} of the reported issue`}
                                                    />
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => removeImage(index)}
                                                    aria-label={`Remove image ${index + 1}`}
                                                    className="remove-image-button"
                                                >
                                                    <X size={14} />
                                                    Remove
                                                </button>
                                            </div>
                                        ))}

                                    </div>

                                </div>
                            )}

                        </div>

                        <button
                            type="submit"
                            className="primary-button full-width"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Submitting report..."
                                : "Submit report"
                            }

                            {!submitting && <ArrowRight size={15} />}
                        </button>

                    </form>

                    {message && (
                        <p
                            className={
                                messageType === "error"
                                    ? "error-message"
                                    : "success-message"
                            }
                            role="status"
                        >
                            {message}
                        </p>
                    )}

                </section>

            </div>

        </main>
    );
}

export default ReportIssue;
