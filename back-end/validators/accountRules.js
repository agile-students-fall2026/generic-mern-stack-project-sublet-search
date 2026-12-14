// Limits and format checks shared by signup and the profile routes.
export const LIMITS = {
    name: 100,
    email: 254, // longest address SMTP allows
    passwordMin: 8,
    passwordMaxBytes: 72, // bcrypt ignores everything after 72 bytes
    bio: 500,
    school: 100,
    city: 100,
};

// Something@something.tld, no spaces. Real validation is the confirmation email.
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Returns an error message, or null when the signup fields are fine.
// `name`, `email` and `password` are already known to be non-empty strings.
export function signupError({ name, email, password }) {
    if (name.trim().length > LIMITS.name) {
        return `Name must be ${LIMITS.name} characters or fewer.`;
    }
    const cleanEmail = email.trim();
    if (cleanEmail.length > LIMITS.email) {
        return `Email must be ${LIMITS.email} characters or fewer.`;
    }
    if (!EMAIL_FORMAT.test(cleanEmail)) {
        return "Enter a valid email address.";
    }
    return passwordError(password);
}

// Returns an error message, or null when a new password is acceptable.
export function passwordError(password) {
    if (password.length < LIMITS.passwordMin) {
        return `Password must be at least ${LIMITS.passwordMin} characters.`;
    }
    if (Buffer.byteLength(password) > LIMITS.passwordMaxBytes) {
        return `Password is too long (max ${LIMITS.passwordMaxBytes} bytes).`;
    }
    return null;
}

// Returns an error message for the first profile field that is too long, else null.
export function profileLengthError(body) {
    for (const field of ["name", "bio", "school", "city"]) {
        if (typeof body[field] === "string" && body[field].trim().length > LIMITS[field]) {
            return `${field} must be ${LIMITS[field]} characters or fewer.`;
        }
    }
    return null;
}
