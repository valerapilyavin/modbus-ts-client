import { MbCmdInterface } from "./MBCmd.js";
import { MBNetFactory, MBNet } from "./MBNet.js";
import { MBClientInterface } from "./MBClientInterface.js";
/************************************************************************************************************/
/************************************************************************************************************/
/************************************************************************************************************/
declare namespace MBNetClientASync {
    type CArg = MBNetFactory.CArg & {
        interFrameTimeout?: number;
        rdTimeout?: number;
        wrTimeout?: number;
        syncMode?: boolean;
        closeQueueAtError?: boolean;
    };
}
declare class MBNetClientASync implements MBClientInterface {
    constructor(type: MBNet.ConnectionType, value: MBNetClientASync.CArg);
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
    private _errTO;
    private $interFrameTimeout;
    private $wrTimeout;
    private $rdTimeout;
    private $socket;
    private $queueSync;
    private $queueASync;
    private $packet;
    private $packetReader;
    private $lineType;
    private $autoOpen;
    private $closeState;
    private $closeQueueAtError;
    private $destroyed;
}
/************************************************************************************************************/
/************************************************************************************************************/
/************************************************************************************************************/
export declare namespace MBNetClient {
    type CArg = MBNetClientASync.CArg;
}
export declare class MBNetClient implements MBClientInterface {
    constructor(type: MBNet.ConnectionType, value: MBNetClient.CArg);
    fetch<T extends MbCmdInterface>(cmd: T, timeout?: {
        rdTimeout?: number;
        wrTimeout?: number;
        interFrameTimeout?: number;
    } | number): Promise<T>;
    close(sync?: boolean): Promise<void>;
    destroy(sync?: boolean): Promise<void>;
    get closed(): Promise<boolean>;
    private $client;
}
export {};
