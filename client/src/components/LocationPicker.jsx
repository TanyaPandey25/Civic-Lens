import {
    BUILDING_NAMES,
    EMPTY_PLACE,
    OUTDOOR_SPOTS,
    SOMEWHERE_ELSE,
    getDetailExample,
    getFloors,
    getFullName,
    getLibraries,
    getRoomGroups,
    hasOtherLabs
} from "../data/campusPlaces";

const MAX_TEXT = 60;

const Options = ({ items }) =>
    items.map(item => (
        <option key={item} value={item}>
            {getFullName(item)}
        </option>
    ));

// Asks where the problem is. "place" holds the choices so far, see EMPTY_PLACE.
function LocationPicker({ place, onChange }) {
    const { isOutside, building, floor, room, lab, spot, detail } = place;

    const floors = getFloors(building);
    const libraries = getLibraries(building);
    const isLibrary = libraries.includes(floor);
    const canTypeLab = hasOtherLabs(building, floor);
    const hasLab = canTypeLab && lab.trim() !== "";

    // A lab that is not in the list is described by the classroom next to it
    const roomGroups = getRoomGroups(building, floor)
        .filter(group => !hasLab || group.name === "Classrooms");

    // The Sports Complex and the canteen have no floors to choose from
    const hasFloors = !building || floors.length > 0;

    const update = (changes) => onChange({ ...place, ...changes });

    const chooseLab = (event) => {
        const isClassroom = getRoomGroups(building, floor).some(group =>
            group.name === "Classrooms" && group.rooms.includes(room)
        );

        update({
            lab: event.target.value,
            room: event.target.value.trim() && !isClassroom ? "" : room
        });
    };

    return (
        <>
            <fieldset className="place-choice">
                <legend>Where is it?</legend>

                {[
                    { label: "Inside a building", value: false },
                    { label: "Outside, on campus", value: true }
                ].map(({ label, value }) => (
                    <label key={label}>
                        <input
                            type="radio"
                            name="issue-area"
                            checked={isOutside === value}
                            onChange={() =>
                                onChange({ ...EMPTY_PLACE, isOutside: value })
                            }
                        />
                        {label}
                    </label>
                ))}
            </fieldset>

            {isOutside ? (
                <>
                    <label htmlFor="issue-spot">Select spot</label>

                    <select
                        id="issue-spot"
                        value={spot}
                        onChange={event => update({ spot: event.target.value })}
                        required
                    >
                        <option value="">Choose a spot</option>
                        <Options items={OUTDOOR_SPOTS} />
                    </select>
                </>
            ) : (
                <>
                    <label htmlFor="issue-building">Select building</label>

                    <select
                        id="issue-building"
                        value={building}
                        onChange={event =>
                            onChange({
                                ...EMPTY_PLACE,
                                building: event.target.value
                            })
                        }
                        required
                    >
                        <option value="">Choose a building</option>
                        <Options items={BUILDING_NAMES} />
                    </select>
                </>
            )}

            {!isOutside && hasFloors && (
                <>
                    <label htmlFor="issue-floor">
                        {libraries.length > 0
                            ? "Select floor or library"
                            : "Select floor"}
                    </label>

                    <select
                        id="issue-floor"
                        value={floor}
                        onChange={event =>
                            update({ floor: event.target.value, room: "" })
                        }
                        disabled={!building}
                        required
                    >
                        <option value="">
                            {!building
                                ? "Select a building first"
                                : libraries.length > 0
                                    ? "Choose a floor or library"
                                    : "Choose a floor"}
                        </option>

                        {libraries.length > 0 ? (
                            <>
                                <optgroup label="Floors">
                                    <Options items={floors} />
                                </optgroup>
                                <optgroup label="Libraries">
                                    <Options items={libraries} />
                                </optgroup>
                            </>
                        ) : (
                            <Options items={floors} />
                        )}
                    </select>
                </>
            )}

            {!isOutside && hasFloors && !isLibrary && (
                <>
                    {canTypeLab && (
                        <>
                            <label htmlFor="issue-lab">
                                Lab name
                                <span className="optional-text">
                                    {" "}(optional, only if it is in a lab)
                                </span>
                            </label>

                            <input
                                id="issue-lab"
                                type="text"
                                value={lab}
                                onChange={chooseLab}
                                placeholder="For example, DBMS Lab"
                                maxLength={MAX_TEXT}
                                autoComplete="off"
                            />
                        </>
                    )}

                    <label htmlFor="issue-room">
                        {hasLab
                            ? "Select the classroom nearest to the lab"
                            : "Select room or area"}
                    </label>

                    <select
                        id="issue-room"
                        value={room}
                        onChange={event => update({ room: event.target.value })}
                        disabled={!floor}
                        required
                    >
                        <option value="">
                            {!floor
                                ? "Select a floor first"
                                : hasLab
                                    ? "Choose the nearest classroom"
                                    : "Choose a place"}
                        </option>

                        {roomGroups.map(group => (
                            <optgroup key={group.name} label={group.name}>
                                <Options items={group.rooms} />
                            </optgroup>
                        ))}
                    </select>
                </>
            )}

            <label htmlFor="issue-detail">
                Where exactly?
                {spot !== SOMEWHERE_ELSE && (
                    <span className="optional-text"> (optional)</span>
                )}
            </label>

            <input
                id="issue-detail"
                type="text"
                value={detail}
                onChange={event => update({ detail: event.target.value })}
                placeholder={`For example, ${getDetailExample(place)}`}
                maxLength={MAX_TEXT}
                autoComplete="off"
                required={spot === SOMEWHERE_ELSE}
            />
        </>
    );
}

export default LocationPicker;
