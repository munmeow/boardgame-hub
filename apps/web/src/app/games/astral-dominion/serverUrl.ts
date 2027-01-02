// Preview must explicitly use a separate backend; never silently connect this new game to production.
export const gemstoneServerUrl=import.meta.env.VITE_GEMSTONE_SERVER_URL || (["localhost","127.0.0.1"].includes(window.location.hostname)?"http://localhost:3001":"");
