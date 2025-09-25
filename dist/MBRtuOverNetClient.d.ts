import { MbCmdInterface } from "./MBCmd.js";
import { MBNetFactory, MBNet } from "./MBNet.js";
import { MBClientInterface } from "./MBClientInterface.js";
export declare namespace MBRtuOverNetClient {
    type CArg = MBNetFactory.CArg & {
        interFrameTimeout?: number;
        rdTimeout?: number;
        wrTimeout?: number;
        closeQueueAtError?: boolean;
    };
}
export declare class MBRtuOverNetClient implements MBClientInterface {
    constructor(type: MBNet.ConnectionType, value: MBRtuOverNetClient.CArg);
    fetch<T extends MbCmdInterface>(cmd: T, timeout?: {
        rdTimeout?: number;
        wrTimeout?: number;
        interFrameTimeout?: number;
    } | number): Promise<T>;
    close(sync?: boolean): Promise<void>;
    destroy(sync?: boolean): Promise<void>;
    get closed(): Promise<boolean>;
    private _write;
    private _read;
    private _errLine;
    private _errCmd;
    private _errSTR;
    private $interFrameTimeout;
    private $rdTimeout;
    private $wrTimeout;
    private $socket;
    private $queue;
    private $packet;
    private $lineType;
    private $closeState;
    private $closeQueueAtError;
    private $destroyed;
}
