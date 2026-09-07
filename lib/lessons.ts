// Images embedded in lesson content live in the public "lesson-images" bucket,
// because markdown stores a plain url and a signed one would expire.

export const LESSON_IMAGE_BUCKET = "lesson-images"

export const MAX_LESSON_IMAGE_SIZE = 10 * 1024 * 1024 // 10 МБ

// Mime type -> stored extension. No svg: an svg served from our own domain can
// carry script. Keep in step with docs/sql/2026-09-07-03-lesson-images.sql.
export const LESSON_IMAGE_TYPES: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
}

export const LESSON_IMAGE_ACCEPT = Object.keys(LESSON_IMAGE_TYPES).join(",")
