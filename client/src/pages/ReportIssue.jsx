
import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { API } from "../config/api";
import { useDraft } from "../hooks/useDraft";
import LocationPicker from "../components/LocationPicker";
import { EMPTY_PLACE, formatPlace } from "../data/campusPlaces";
import { shrinkImage } from "../utils/shrinkImage";
import {
    TriangleAlert,
    Upload,
    Image as ImageIcon,
    X,
    ArrowRight,
    Check,
    CheckCircle2
} from "lucide-react";

const MIN_DESCRIPTION = 5;
const MAX_IMAGES = 4;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

function ReportIssue() {
    const { token } = useAuth();

    const [description, setDescription] = useDraft("report-description", "");
    const [place, setPlace] = useDraft("report-place", EMPTY_PLACE);
    const location = formatPlace(place);

    const [markedDangerous, setMarkedDangerous] = useDraft(
        "report-dangerous",
        false
    );

    const [images, setImages] = useDraft("report-images", []);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [isDragging, setIsDragging] = useState(false);

    // Why the server doubts each photo, in the same order as the photos
    const [photoWarnings, setPhotoWarnings] = useDraft(
        "report-photo-warnings",
        []
    );

    // Whether each photo breaks the community guidelines
    const [refusedPhotos, setRefusedPhotos] = useDraft(
        "report-refused-photos",
        []
    );

    const hasRefusedPhotos = refusedPhotos.some(Boolean);
    const hasPhotoWarnings = photoWarnings.some(Boolean);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");
    const [submittedIssue, setSubmittedIssue] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const missingCharacters = Math.max(
        0,
        MIN_DESCRIPTION - description.trim().length
    );

    // Steps shown beside the form, ticked off as they are filled in
    const steps = [
        { label: "Describe it", isDone: missingCharacters === 0 },
        { label: "Say where it is", isDone: Boolean(location) },
        { label: "Add a photo", isDone: images.length > 0 }
    ];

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

    const handlePlaceChange = (newPlace) => {
        setPlace(newPlace);
        setMessage("");
    };

    // Validate and add multiple images.
    const handleImages = async (files) => {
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
        }

        const readyFiles = await Promise.all(
            selectedFiles.map(file =>
                file.size > MAX_IMAGE_SIZE ? shrinkImage(file) : file
            )
        );

        const failedIndex = readyFiles.findIndex(
            file => !file || file.size > MAX_IMAGE_SIZE
        );

        if (failedIndex !== -1) {
            setMessageType("error");
            setMessage(
                `${selectedFiles[failedIndex].name} could not be opened. Please choose another photo.`
            );
            return;
        }

        setImages(previousImages =>
            [...previousImages, ...readyFiles].slice(0, MAX_IMAGES)
        );

        setPhotoWarnings([]);
        setRefusedPhotos([]);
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

        setPhotoWarnings(previousWarnings =>
            previousWarnings.filter(
                (_, index) => index !== indexToRemove
            )
        );

        setRefusedPhotos(previousRefused =>
            previousRefused.filter(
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

        // The browser accepts a required box that holds only spaces
        if (!location) {
            setMessageType("error");
            setMessage("Say where the problem is.");
            return;
        }

        if (images.length === 0) {
            setMessageType("error");
            setMessage("Add at least one photo of the problem.");
            document.getElementById("issue-image").focus();
            return;
        }

        try {
            setSubmitting(true);
            setMessage("");
            setSubmittedIssue(null);

            const formData = new FormData();

            formData.append("description", description);
            formData.append("location", location);
            formData.append("markedDangerous", String(markedDangerous));
            formData.append("photosConfirmed", String(hasPhotoWarnings));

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
            setSubmittedIssue(response.data.report || null);

            setDescription("");
            setPlace(EMPTY_PLACE);
            setMarkedDangerous(false);
            setImages([]);
            setPhotoWarnings([]);
            setRefusedPhotos([]);

            const input = document.getElementById("issue-image");
            if (input) input.value = "";

        } catch (error) {
            setPhotoWarnings(error.response?.data?.photoWarnings || []);
            setRefusedPhotos(error.response?.data?.refusedPhotos || []);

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

                    <ol className="report-steps">
                        {steps.map(step => (
                            <li
                                key={step.label}
                                className={step.isDone ? "is-done" : ""}
                            >
                                <span>
                                    {step.isDone && (
                                        <Check size={15} strokeWidth={3} />
                                    )}
                                </span>
                                {step.label}
                            </li>
                        ))}
                    </ol>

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
                            <span className="optional-text">
                                {" "}(at least {MIN_DESCRIPTION} characters)
                            </span>
                        </label>

                        <textarea
                            id="issue-description"
                            value={description}
                            onChange={event =>
                                setDescription(event.target.value)
                            }
                            placeholder="Tell us what happened..."
                            required
                            minLength={MIN_DESCRIPTION}
                            aria-describedby="description-hint"
                        />

                        <p
                            id="description-hint"
                            className="description-hint"
                            role="status"
                        >
                            {description && missingCharacters > 0 &&
                                `Too short. Please write at least ${missingCharacters} more ${
                                    missingCharacters === 1
                                        ? "character"
                                        : "characters"
                                }.`}
                        </p>

                        <p className="field-note">
                            Please follow our{" "}
                            <Link to="/guidelines">
                                community guidelines
                            </Link>.
                        </p>

                        <label
                            htmlFor="issue-dangerous"
                            className="danger-check"
                        >
                            <input
                                id="issue-dangerous"
                                type="checkbox"
                                checked={markedDangerous}
                                onChange={event =>
                                    setMarkedDangerous(event.target.checked)
                                }
                            />

                            <span>
                                <strong>
                                    Someone could get hurt right now
                                </strong>
                                Tick this for anything dangerous. Staff are
                                alerted immediately.
                            </span>
                        </label>

                        <LocationPicker
                            place={place}
                            onChange={handlePlaceChange}
                        />

                        <label htmlFor="issue-image">
                            Photographs
                            <span className="optional-text">
                                {" "}(at least one)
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
                                    JPG, PNG or WEBP. Only take a photo if
                                    it is safe.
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
                                className="visually-hidden"
                                multiple
                            />

                            {images.length > 0 && (
                                <div
                                    className={`image-preview ${
                                        submitting ? "is-checking" : ""
                                    }`}
                                >

                                    <div className="preview-heading">
                                        <span>
                                            <ImageIcon size={14} />
                                            Image previews ({images.length})
                                        </span>
                                    </div>

                                    <div className="image-preview-grid">

                                        {images.map((image, index) => (
                                            <div
                                                className={`image-preview-item ${
                                                    refusedPhotos[index]
                                                        ? "is-refused"
                                                        : photoWarnings[index]
                                                            ? "is-doubtful"
                                                            : ""
                                                }`}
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

                                                {photoWarnings[index] && (
                                                    <p>
                                                        {photoWarnings[index]}
                                                    </p>
                                                )}
                                            </div>
                                        ))}

                                    </div>

                                </div>
                            )}

                        </div>

                        {hasRefusedPhotos && (
                            <p className="photo-check is-refused" role="alert">
                                <TriangleAlert size={20} />
                                <span>
                                    <strong>
                                        This can't be posted yet
                                    </strong>
                                    Remove the photos marked in red, as they
                                    may break our community guidelines. If
                                    this is a mistake, take a new photo that
                                    shows only the problem.
                                </span>
                            </p>
                        )}

                        {hasPhotoWarnings && !hasRefusedPhotos && (
                            <p className="photo-check" role="alert">
                                <TriangleAlert size={20} />
                                <span>
                                    <strong>
                                        Do your photos show the problem?
                                    </strong>
                                    Replace the marked ones, or submit anyway
                                    if they are right. Management will see
                                    that they need checking.
                                </span>
                            </p>
                        )}

                        <button
                            type="submit"
                            className="primary-button full-width"
                            disabled={submitting || hasRefusedPhotos}
                        >
                            {submitting
                                ? "Checking photos and submitting..."
                                : hasPhotoWarnings && !hasRefusedPhotos
                                    ? "Submit anyway"
                                    : "Submit report"
                            }

                            {!submitting && <ArrowRight size={15} />}
                        </button>

                    </form>

                    {message && !hasPhotoWarnings && (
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

                    {message && messageType === "success" && submittedIssue && (
                        <div className="submitted-summary">
                            {submittedIssue.isEmergency && (
                                <p>
                                    <strong>
                                        This looks like an emergency.
                                    </strong>
                                    {" "}Move to a safe place and tell campus
                                    staff or security in person. Do not rely
                                    on this report alone.
                                </p>
                            )}

                            <dl>
                                <div>
                                    <dt>Category</dt>
                                    <dd>
                                        {[
                                            submittedIssue.category,
                                            ...(submittedIssue.otherCategories || [])
                                        ].join(", ")}
                                    </dd>
                                </div>
                                <div>
                                    <dt>Severity</dt>
                                    <dd>{submittedIssue.severity}</dd>
                                </div>
                                <div>
                                    <dt>Students reporting</dt>
                                    <dd>{submittedIssue.reportCount}</dd>
                                </div>
                            </dl>

                            <Link to={`/issues/${submittedIssue.id}`}>
                                View the issue
                            </Link>
                        </div>
                    )}

                </section>

            </div>

        </main>
    );
}

export default ReportIssue;
