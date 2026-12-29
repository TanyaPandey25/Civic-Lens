
import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    ClipboardList,
    RefreshCw,
    SlidersHorizontal,
    RotateCcw,
    Search
} from "lucide-react";

import IssueCard from "../components/IssueCard";
import MonthlyReport from "../components/admin/MonthlyReport";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { matchesSearch } from "../utils/searchIssues";
import {
    BUILDING_NAMES,
    OUTDOOR_SPOTS,
    OUTSIDE,
    getFloors,
    getLibraries,
    getRoomGroups,
    parsePlace
} from "../data/campusPlaces";

const severities = ["Low", "Medium", "High"];

const statuses = [
    "Reported",
    "Under Investigation",
    "Action Taken",
    "Resolved"
];

function BrowseIssues() {
    const { user, isAdmin } = useAuth();

    const [issues, setIssues] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    // Filter states
    const [building, setBuilding] = useState("");
    const [area, setArea] = useState("");
    const [room, setRoom] = useState("");
    const [category, setCategory] = useState("");
    const [severity, setSeverity] = useState("");
    const [status, setStatus] = useState("");

    // Management only. Starts on the admin's own department.
    const ownDepartment = isAdmin ? user.department : null;
    const [department, setDepartment] = useState(ownDepartment?.id || "");

    const fetchIssues = async () => {
        try {
            setLoading(true);
            setError("");

            const [response, departmentResponse] = await Promise.all([
                axios.get(`${API}/issues`),
                isAdmin ? axios.get(`${API}/departments`) : null
            ]);

            setDepartments(departmentResponse?.data.departments || []);
            setIssues(
                Array.isArray(response.data.issues)
                    ? response.data.issues
                    : []
            );

        } catch (err) {
            setError("We couldn't load the reports. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIssues();
    }, []);

    // Get categories from the reports currently loaded.
    const categories = [
        ...new Set(
            issues
                .flatMap(issue => [
                    issue.category || "General",
                    ...(issue.otherCategories || [])
                ])
        )
    ].sort((a, b) => a.localeCompare(b));

    const selectedDepartment = departments.find(
        item => item.id === department
    );

    // Places on the campus list, then any others that saved reports mention,
    // such as a lab that a student typed in
    const savedPlaces = issues.map(issue => parsePlace(issue.location));

    const areas = [
        ...new Set([
            ...(building === OUTSIDE
                ? OUTDOOR_SPOTS
                : [...getFloors(building), ...getLibraries(building)]),
            ...savedPlaces
                .filter(place => place.building === building)
                .map(place => place.area)
        ])
    ].filter(Boolean);

    const rooms = [
        ...new Set([
            ...getRoomGroups(building, area).flatMap(group => group.rooms),
            ...savedPlaces
                .filter(place =>
                    place.building === building && place.area === area
                )
                .map(place => place.room)
        ])
    ].filter(Boolean);

    // Apply all selected filters together.
    const filteredIssues = issues.filter(issue => {
        const place = parsePlace(issue.location);

        const matchesBuilding =
            !building || place.building === building;

        const matchesArea = !area || place.area === area;
        const matchesRoom = !room || place.room === room;

        // A report about two problems belongs to both categories
        const issueCategories = [
            issue.category || "General",
            ...(issue.otherCategories || [])
        ];

        const matchesCategory =
            !category || issueCategories.includes(category);

        const matchesSeverity =
            !severity || issue.severity === severity;

        const matchesStatus =
            !status || issue.status === status;

        const matchesDepartment =
            !selectedDepartment ||
            issueCategories.some(item =>
                selectedDepartment.categories.includes(item)
            );

        return (
            matchesSearch(issue, search) &&
            matchesBuilding &&
            matchesArea &&
            matchesRoom &&
            matchesCategory &&
            matchesSeverity &&
            matchesStatus &&
            matchesDepartment
        );
    });

    const hasActiveFilters =
        search.trim() ||
        building || area || room ||
        category || severity || status || department;

    const clearFilters = () => {
        setSearch("");
        setBuilding("");
        setArea("");
        setRoom("");
        setCategory("");
        setSeverity("");
        setStatus("");
        setDepartment("");
    };

    const handleBuildingChange = (event) => {
        setBuilding(event.target.value);
        setArea("");
        setRoom("");
    };

    const handleAreaChange = (event) => {
        setArea(event.target.value);
        setRoom("");
    };

    return (
        <main className="issues-page">

            <div className="page-heading">

                <p className="eyebrow">
                    THE CAMPUS DIRECTORY
                </p>

                <h1>
                    What's happening on campus?
                </h1>

                <p>
                    A shared record of campus concerns.
                    Browse reported issues and follow their
                    progress from submission to resolution.
                </p>

            </div>

            <div className="directory-toolbar">

                <div>
                    <span className="directory-count">
                        {loading ? "—" : filteredIssues.length}
                    </span>

                    <span className="directory-count-label">
                        {hasActiveFilters
                            ? "MATCHING ISSUES"
                            : filteredIssues.length === 1
                                ? "REPORTED ISSUE"
                                : "REPORTED ISSUES"}
                    </span>
                </div>

                {isAdmin && !loading && !error && (
                    <MonthlyReport issues={issues} />
                )}

                <button
                    type="button"
                    className="refresh-button"
                    onClick={fetchIssues}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>

            </div>

            {!loading && !error && issues.length > 0 && (

                <section className="issue-filters">

                    <div className="filters-heading">

                        <div className="filters-title">
                            <SlidersHorizontal size={22} />

                            <div>
                                <h2>Filter reports</h2>
                                <p>
                                    Search, or narrow down issues by location and status.
                                </p>
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                className="clear-filters-button"
                                onClick={clearFilters}
                            >
                                <RotateCcw size={16} />
                                Clear filters
                            </button>
                        )}

                    </div>

                    <div className="issue-search">
                        <Search size={19} />
                        <input
                            type="search"
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                            placeholder="Search by problem or place, such as projector or CR-203"
                            aria-label="Search issues"
                        />
                    </div>

                    <div className="filters-grid">

                        {isAdmin && (
                            <div className="filter-field">
                                <label htmlFor="filter-department">
                                    Department
                                </label>

                                <select
                                    id="filter-department"
                                    value={department}
                                    onChange={event => {
                                        setDepartment(event.target.value);
                                        setCategory("");
                                    }}
                                >
                                    <option value="">All departments</option>

                                    {departments.map(item => (
                                        <option key={item.id} value={item.id}>
                                            {item.name}
                                            {item.id === ownDepartment?.id
                                                ? " (yours)"
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="filter-field">
                            <label htmlFor="filter-building">
                                Building
                            </label>

                            <select
                                id="filter-building"
                                value={building}
                                onChange={handleBuildingChange}
                            >
                                <option value="">All buildings</option>

                                {[...BUILDING_NAMES, OUTSIDE].map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-field">
                            <label htmlFor="filter-area">
                                {building === OUTSIDE ? "Spot" : "Floor"}
                            </label>

                            <select
                                id="filter-area"
                                value={area}
                                onChange={handleAreaChange}
                                disabled={areas.length === 0}
                            >
                                <option value="">
                                    {building === OUTSIDE
                                        ? "All spots"
                                        : "All floors"}
                                </option>

                                {areas.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-field">
                            <label htmlFor="filter-room">
                                Room or area
                            </label>

                            <select
                                id="filter-room"
                                value={room}
                                onChange={event =>
                                    setRoom(event.target.value)
                                }
                                disabled={!area || rooms.length === 0}
                            >
                                <option value="">
                                    All rooms and areas
                                </option>

                                {rooms.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-field">
                            <label htmlFor="filter-category">
                                Category
                            </label>

                            <select
                                id="filter-category"
                                value={category}
                                onChange={event =>
                                    setCategory(event.target.value)
                                }
                            >
                                <option value="">All categories</option>

                                {categories.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-field">
                            <label htmlFor="filter-severity">
                                Severity
                            </label>

                            <select
                                id="filter-severity"
                                value={severity}
                                onChange={event =>
                                    setSeverity(event.target.value)
                                }
                            >
                                <option value="">All severities</option>

                                {severities.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="filter-field">
                            <label htmlFor="filter-status">
                                Status
                            </label>

                            <select
                                id="filter-status"
                                value={status}
                                onChange={event =>
                                    setStatus(event.target.value)
                                }
                            >
                                <option value="">All statuses</option>

                                {statuses.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>

                </section>
            )}

            {loading ? (

                <div className="loading-message">
                    <RefreshCw size={19} className="loading-icon" />
                    <p>Loading campus reports...</p>
                </div>

            ) : error ? (

                <div className="directory-empty">

                    <ClipboardList size={28} />

                    <h2>Couldn't load the reports.</h2>

                    <p>{error}</p>

                    <button
                        className="primary-button"
                        onClick={fetchIssues}
                    >
                        Try again
                    </button>

                </div>

            ) : issues.length === 0 ? (

                <div className="directory-empty">

                    <ClipboardList size={32} />

                    <h2>Nothing reported yet.</h2>

                    <p>
                        Every improvement starts with someone
                        speaking up. Be the first to report
                        a campus problem.
                    </p>

                    <Link
                        to="/report"
                        className="primary-button"
                    >
                        Submit the first report
                        <ArrowRight size={15} />
                    </Link>

                </div>

            ) : filteredIssues.length === 0 ? (

                <div className="directory-empty filter-empty">

                    <SlidersHorizontal size={30} />

                    <h2>No matching reports.</h2>

                    <p>
                        No reports match your search and filters. Try
                        fewer words, or clear them all.
                    </p>

                    <button
                        type="button"
                        className="primary-button"
                        onClick={clearFilters}
                    >
                        <RotateCcw size={14} />
                        Clear filters
                    </button>

                </div>

            ) : (

                <div className="issues-grid">
                    {filteredIssues.map((issue, index) => (
                        <IssueCard
                            key={issue.id}
                            issue={issue}
                            order={index}
                        />
                    ))}
                </div>

            )}

        </main>
    );
}

export default BrowseIssues;
