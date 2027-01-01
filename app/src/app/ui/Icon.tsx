/**
 * Line icons on a 24×24 grid, drawn with the text colour. Power-ups go by
 * their kind.
 */
const PATHS = {
    back: "M15 5l-7 7 7 7",
    chevron: "M6 9l6 6 6-6",
    close: "M6 6l12 12M18 6L6 18",
    backspace: "M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5",
    lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
    chat: "M4 5h16v11H11l-5 4v-4H4z",
    send: "M20 4L3.5 10.5l7 3zM20 4l-6.5 16.5-3-7z",
    crown: "M4 18h16M4 14.5L3 7l5 3.5L12 5l4 5.5L21 7l-1 7.5z",
    bot: "M5 9h14v10H5zM12 9V5M9.5 13v1.5M14.5 13v1.5M2.5 13v2.5M21.5 13v2.5",
    region: "M12 3l8 4.5v9L12 21l-8-4.5v-9z",
    shield: "M12 3l7.5 3v5.5c0 4.5-3 7.8-7.5 9.5-4.5-1.7-7.5-5-7.5-9.5V6z",
    bolt: "M13 3L5 13.5h6L10 21l8-10.5h-6z",
    swords:
        "M4 4l12 12M20 4L8 16M13.5 18.5l5-5M10.5 18.5l-5-5M16 16l4 4M8 16l-4 4",
    fiftyFifty: "M18 5L6 19M5 7h5M7.5 4.5v5M14 17h5",
    rangeFinder:
        "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 2v5M12 17v5M2 12h5M17 12h5",
    fortify:
        "M4 5h16v14H4zM4 9.7h16M4 14.3h16M12 5v4.7M8 9.7v4.6M16 9.7v4.6M12 14.3V19",
    extraTime:
        "M12 6a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M12 10v3.5l2.5 1.5M9.5 3h5",
    scout:
        "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6",
};

export function Icon({
    name,
    filled = false,
}: {
    name: keyof typeof PATHS;
    filled?: boolean;
}) {
    return (
        <svg
            className="icon"
            viewBox="0 0 24 24"
            fill={filled ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={PATHS[name]} />
        </svg>
    );
}
