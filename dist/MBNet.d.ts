export interface MBNetInterface {
    open: (closeState: {
        closed: boolean;
    }) => Promise<void>;
    close: () => Promise<void>;
    read: (dataHandler: (data: Buffer | null) => boolean, timeout: {
        timeout: number;
        interFrameTimeout: number;
    }, closeState: {
        closed: boolean;
    }) => Promise<void>;
    write: (data: Buffer, timeout: number, closeState: {
        closed: boolean;
    }) => Promise<void>;
    readonly closed: Promise<boolean>;
    addReadHandler(handler: (data: Buffer | Error) => void): void;
    deleteReadHandler(): void;
}
export declare namespace MBNet {
    type ConnectionType = 'TCP' | 'UDP';
}
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
export declare namespace MBNetUDP {
    type CArg = {
        remoteIp: string;
        remotePort: number;
        localIp?: string;
        localPort?: number;
        closeTimeout?: number;
    };
}
export declare class MBNetUDP implements MBNetInterface {
    constructor(value: MBNetUDP.CArg);
    addReadHandler(handler: (data: Buffer | Error) => void): void;
    deleteReadHandler(): void;
    open(closeState: {
        closed: boolean;
    }): Promise<void>;
    _open(closeState: {
        closed: boolean;
    }): Promise<void>;
    close(): Promise<void>;
    read(dataHandler: (data: Buffer | null) => boolean, timeout: {
        timeout: number;
        interFrameTimeout: number;
    }, closeState: {
        closed: boolean;
    }): Promise<void>;
    write(data: Buffer, timeout: number, closeState: {
        closed: boolean;
    }): Promise<void>;
    get closed(): Promise<boolean>;
    private _read;
    private _write;
    private _connect;
    private _bind;
    private get _closed();
    private _destroy;
    private _err;
    private _errTO;
    private _errSTR;
    private _emitReadHandler;
    private $socket;
    private $remoteIp;
    private $remotePort;
    private $localIp?;
    private $localPort?;
    private $udpType;
    private $readHandler;
    private $queue;
    private $closeTimeout;
}
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
export declare namespace MBNetTCP {
    type CArg = MBNetUDP.CArg & {
        connectTimeout?: number;
        nagle?: boolean;
        keepAlIveinitialDelay?: number;
    };
}
export declare class MBNetTCP implements MBNetInterface {
    constructor(value: MBNetTCP.CArg);
    addReadHandler(handler: (data: Buffer | Error) => void): void;
    deleteReadHandler(): void;
    open(closeState: {
        closed: boolean;
    }): Promise<void>;
    _open(closeState: {
        closed: boolean;
    }): Promise<void>;
    close(): Promise<void>;
    read(dataHandler: (data: Buffer | null) => boolean, timeout: {
        timeout: number;
        interFrameTimeout: number;
    }, closeState: {
        closed: boolean;
    }): Promise<void>;
    write(data: Buffer, timeout: number, closeState: {
        closed: boolean;
    }): Promise<void>;
    get closed(): Promise<boolean>;
    private _connect;
    private _read;
    private _write;
    private get _closed();
    private _destroy;
    private _err;
    private _errTO;
    private _errSTR;
    private _emitReadHandler;
    private $socket;
    private $remoteIp;
    private $remotePort;
    private $localIp?;
    private $localPort?;
    private $tcpType;
    private $connectTimeout;
    private $readHandler;
    private $queue;
    private $nagle;
    private $keepAlIveinitialDelay?;
    private $closeTimeout;
}
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
export declare namespace MBNetFactory {
    type CArg = MBNetTCP.CArg;
}
export declare class MBNetFactory {
    static create(type: MBNet.ConnectionType, value: MBNetFactory.CArg): MBNetInterface;
}
