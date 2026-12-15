export const API_URL = import.meta.env.VITE_API_URL || "";

export const imageUrl = (path) => path?.startsWith("/uploads/") ? `${API_URL}${path}` : path;