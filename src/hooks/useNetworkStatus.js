import { useState, useEffect } from "react";

function readConnection() {
    const conn = navigator.connection;

    if (!conn) return null;

    return {
        effectiveType: conn.effectiveType,
        downlink: conn.downlink,
        rtt: conn.rtt,
    };
}

export default function useNetworkStatus() {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [connection, setConnection] = useState(readConnection);

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            setConnection(readConnection());
        };

        const handleOffline = () => {
            setIsOnline(false);
        };

        const handleConnectionChange = () => {
            setConnection(readConnection());
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        const conn = navigator.connection;
        if (conn) {
            conn.addEventListener("change", handleConnectionChange);
        }

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
            if (conn) {
                conn.removeEventListener("change", handleConnectionChange);
            }
        };
    }, []);

    return { isOnline, connection };
}