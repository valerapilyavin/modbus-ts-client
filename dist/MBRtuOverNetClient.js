import { MBNetFactory } from "./MBNet.js";
import { MBPQueue } from "./MBPQueue.js";
import { MBPacket } from "./MBPacket.js";
import { MBError } from "./MBErrors.js";
import { MB_DEFAULT_INTER_FRAME_TIMEOUT, MB_DEFAULT_RD_TIMEOUT, MB_DEFAULT_WR_TIMEOUT, mbMinMaxTimeout, mbMinMaxFrameTimeout } from "./MBClientInterface.js";
export class MBRtuOverNetClient {
    constructor(type, value) {
        this.$lineType = type;
        if (typeof value.interFrameTimeout == 'number') {
            this.$interFrameTimeout = mbMinMaxFrameTimeout(value.interFrameTimeout);
        }
        if (typeof value.rdTimeout == 'number') {
            this.$rdTimeout = mbMinMaxTimeout(value.rdTimeout);
        }
        if (typeof value.wrTimeout == 'number') {
            this.$wrTimeout = mbMinMaxTimeout(value.wrTimeout);
        }
        if (typeof value.closeQueueAtError == 'boolean') {
            this.$closeQueueAtError = value.closeQueueAtError;
        }
        this.$socket = MBNetFactory.create(type, value);
    }
    fetch(cmd, timeout) {
        const closeState = this.$closeState;
        return this.$queue.addSync(async () => {
            try {
                if (this.$destroyed) {
                    throw this._errCmd({ title: "Fetch error",
                        detail: "Port closed" });
                }
                let _rdTimeout = this.$rdTimeout;
                let _wrTimeout = this.$wrTimeout;
                let _interFrameTimeout = this.$interFrameTimeout;
                if (typeof timeout != 'undefined') {
                    if (typeof timeout == 'number') {
                        _rdTimeout = mbMinMaxTimeout(timeout);
                    }
                    else if (typeof timeout == 'object') {
                        if (typeof timeout.rdTimeout == 'number') {
                            _rdTimeout = mbMinMaxTimeout(timeout.rdTimeout);
                        }
                        if (typeof timeout.wrTimeout == 'number') {
                            _wrTimeout = mbMinMaxTimeout(timeout.wrTimeout);
                        }
                        if (typeof timeout.interFrameTimeout == 'number') {
                            _interFrameTimeout = mbMinMaxFrameTimeout(timeout.interFrameTimeout);
                        }
                    }
                }
                const buffer = cmd.getTxBuffer(this.$packet, false);
                await this.$socket.open(closeState);
                await this._write(buffer, _wrTimeout, closeState);
                if (cmd.deviceID != 0) {
                    await this._read(cmd, _rdTimeout, _interFrameTimeout, closeState);
                    cmd.setRxBuffer(this.$packet, false);
                }
            }
            catch (err) {
                if (this.$closeQueueAtError) {
                    this.$closeState.closed = true;
                    this.$closeState = { closed: false };
                }
                await this.$socket.close();
                let functionCode = -1;
                let deviceID = -1;
                try {
                    functionCode = cmd.functionCode;
                    deviceID = cmd.deviceID;
                }
                catch (e) {
                }
                return Promise.reject(MBError.add(err, { type: 'cmd', title: "Fetch error", lineType: this.$lineType, className: this.constructor.name, FC: functionCode, DI: deviceID }));
            }
            return cmd;
        });
    }
    async close(sync) {
        this.$closeState.closed = true;
        this.$closeState = { closed: false };
        await this.$socket.close();
        if (typeof sync == 'boolean') {
            if (sync == true) {
                return this.$queue.addSync(() => {
                    return Promise.resolve();
                });
            }
        }
    }
    destroy(sync) {
        this.$destroyed = true;
        return this.close(sync);
    }
    get closed() {
        return this.$socket.closed;
    }
    _write(buffer, timeout, closeState) {
        if (closeState.closed) {
            return Promise.reject(this._errLine({ title: "Write error",
                detail: "Socket closed" }));
        }
        return this.$socket.write(buffer, timeout, closeState);
    }
    _read(cmd, timeout, interFrameTimeout, closeState) {
        if (closeState.closed) {
            return Promise.reject(this._errLine({ title: "Read error",
                detail: "Socket closed" }));
        }
        this.$packet.resetPush(false);
        const read = (data) => {
            if (data === null) {
                return true;
            }
            try {
                this.$packet.pushBuffer(data);
            }
            catch (error) {
                throw this._errCmd({ title: "Read error", detail: "Receive buffer overflow" });
            }
            if (cmd.rxHelper(this.$packet, false)) {
                return false;
            }
            return true;
        };
        return this.$socket.read(read, { timeout: timeout, interFrameTimeout: interFrameTimeout }, closeState);
    }
    _errLine(value) {
        return new MBError({ type: 'line', lineType: this.$lineType, title: value.title,
            detail: value.detail, className: this.constructor.name });
    }
    _errCmd(value) {
        return new MBError({ type: 'line', lineType: this.$lineType, title: value.title,
            detail: value.detail, className: this.constructor.name });
    }
    _errSTR(value) {
        return { type: 'cmd', lineType: this.$lineType, title: value.title,
            detail: value.detail, className: this.constructor.name };
    }
    $interFrameTimeout = MB_DEFAULT_INTER_FRAME_TIMEOUT;
    $rdTimeout = MB_DEFAULT_RD_TIMEOUT;
    $wrTimeout = MB_DEFAULT_WR_TIMEOUT;
    $socket;
    $queue = new MBPQueue();
    $packet = new MBPacket();
    $lineType;
    $closeState = { closed: false };
    $closeQueueAtError = false;
    $destroyed = false;
}
