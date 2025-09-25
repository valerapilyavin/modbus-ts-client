import { MbCmdInterface } from "./MBCmd.js";
import { MBClientInterface } from "./MBClientInterface.js";
export declare namespace MBSerialClient {
    type CArg = {
        port: string;
        baud: number;
        interFrameTimeout?: number;
        rdTimeout?: number;
        wrTimeout?: number;
        closeTimeout?: number;
        closeQueueAtError?: boolean;
    };
}
export declare class MBSerialClient implements MBClientInterface {
    constructor(value: MBSerialClient.CArg);
    static readonly POLL_MS = 30;
    fetch<T extends MbCmdInterface>(cmd: T, timeout?: {
        rdTimeout?: number;
        wrTimeout?: number;
        interFrameTimeout?: number;
    } | number): Promise<T>;
    close(sync?: boolean): Promise<void>;
    destroy(sync?: boolean): Promise<void>;
    get closed(): Promise<boolean>;
    _open(closeState: {
        closed: boolean;
    }): Promise<void>;
    private __open;
    private _write;
    private _read;
    private get _closed();
    private _destroy;
    private _errCmd;
    private _errLine;
    private _errTO;
    private _errSTR;
    private $socket;
    private $interFrameTimeout;
    private $rdTimeout;
    private $wrTimeout;
    private $queue;
    private $packet;
    private $port;
    private $baud;
    private $closeQueue;
    private $closeState;
    private $closeTimeout;
    private $closeQueueAtError;
    private $destroyed;
}
