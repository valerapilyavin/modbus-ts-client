import { MBNetClient } from "./MBNetClient.js";
import { MBRtuOverNetClient } from "./MBRtuOverNetClient.js";
import { MBSerialClient } from "./MBSerialClient.js";
export class MBClient {
    static create(type) {
        let _if;
        switch (type.type) {
            case 'Tcp':
                _if = new MBNetClient('TCP', {
                    remoteIp: type.remoteIp,
                    remotePort: type.remotePort,
                    localIp: type.localIp,
                    localPort: type.localPort,
                    connectTimeout: type.connectTimeout,
                    interFrameTimeout: type.interFrameTimeout,
                    rdTimeout: type.rdTimeout,
                    wrTimeout: type.wrTimeout,
                    syncMode: type.syncMode,
                    nagle: type.nagle,
                    keepAlIveinitialDelay: type.keepAlIveinitialDelay,
                    closeTimeout: type.closeTimeout,
                    closeQueueAtError: type.closeQueueAtError
                });
                break;
            case 'RtuOverTcp':
                _if = new MBRtuOverNetClient('TCP', {
                    remoteIp: type.remoteIp,
                    remotePort: type.remotePort,
                    localIp: type.localIp,
                    localPort: type.localPort,
                    connectTimeout: type.connectTimeout,
                    interFrameTimeout: type.interFrameTimeout,
                    rdTimeout: type.rdTimeout,
                    wrTimeout: type.wrTimeout,
                    nagle: type.nagle,
                    keepAlIveinitialDelay: type.keepAlIveinitialDelay,
                    closeTimeout: type.closeTimeout,
                    closeQueueAtError: type.closeQueueAtError
                });
                break;
            case 'Udp':
                _if = new MBNetClient('UDP', {
                    remoteIp: type.remoteIp,
                    remotePort: type.remotePort,
                    localIp: type.localIp,
                    localPort: type.localPort,
                    interFrameTimeout: type.interFrameTimeout,
                    rdTimeout: type.rdTimeout,
                    wrTimeout: type.wrTimeout,
                    syncMode: type.syncMode,
                    closeTimeout: type.closeTimeout,
                    closeQueueAtError: type.closeQueueAtError
                });
                break;
            case 'RtuOverUdp':
                _if = new MBRtuOverNetClient('UDP', {
                    remoteIp: type.remoteIp,
                    remotePort: type.remotePort,
                    localIp: type.localIp,
                    localPort: type.localPort,
                    interFrameTimeout: type.interFrameTimeout,
                    rdTimeout: type.rdTimeout,
                    wrTimeout: type.wrTimeout,
                    closeTimeout: type.closeTimeout,
                    closeQueueAtError: type.closeQueueAtError
                });
                break;
            case 'Serial':
                _if = new MBSerialClient({
                    port: type.port,
                    baud: type.baud,
                    interFrameTimeout: type.interFrameTimeout,
                    rdTimeout: type.rdTimeout,
                    wrTimeout: type.wrTimeout,
                    closeTimeout: type.closeTimeout,
                    closeQueueAtError: type.closeQueueAtError
                });
                break;
            default:
                throw new Error("MBClient: Unknown input type");
                break;
        }
        return _if;
    }
}
