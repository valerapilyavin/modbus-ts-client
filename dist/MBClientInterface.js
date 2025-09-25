export const MB_DEFAULT_INTER_FRAME_TIMEOUT = 100;
export const MB_DEFAULT_MBAP_INTER_FRAME_TIMEOUT = 200;
export const MB_DEFAULT_RD_TIMEOUT = 1000;
export const MB_DEFAULT_MBAP_RD_TIMEOUT = 1000;
export const MB_DEFAULT_WR_TIMEOUT = 3000;
export const MB_DEFAULT_MBAP_WR_TIMEOUT = 3000;
export const MB_DEFAULT_CONNECT_TIMEOUT = 5000;
export const MB_CLOSE_TIMEOUT = 1000;
const MB_MIN_TIMEOUT = 20;
const MB_MAX_TIMEOUT = 300000;
const MB_MIN_FRAME_TIMEOUT = 20;
const MB_MAX_FRAME_TIMEOUT = 300000;
export function mbMinMaxTimeout(value) {
    value = Math.floor(value);
    if (value > MB_MAX_TIMEOUT) {
        return MB_MAX_TIMEOUT;
    }
    if (value < MB_MIN_TIMEOUT) {
        return MB_MIN_TIMEOUT;
    }
    return value;
}
export function mbMinMaxFrameTimeout(value) {
    value = Math.floor(value);
    if (value > MB_MAX_FRAME_TIMEOUT) {
        return MB_MAX_FRAME_TIMEOUT;
    }
    if (value < MB_MIN_FRAME_TIMEOUT) {
        return MB_MIN_FRAME_TIMEOUT;
    }
    return value;
}
