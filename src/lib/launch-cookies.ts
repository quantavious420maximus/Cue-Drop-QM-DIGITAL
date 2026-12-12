/** Cookies of the waiting room. The session and the device are set in the browser; the token is the proof of admission. */
/** The waiting room session, set in the browser. (Not the Loop one, `BUCLA_SESSION_COOKIE`, `scena_sid`: two different cookies, now two different names.) */
export const QUEUE_SESSION_COOKIE = 'scena_session'
export const DEVICE_COOKIE = 'scena_device'
export const TOKEN_COOKIE = 'scena_queue_token'
