import { MbCmdInterface } from "./MBCmd.js";
export declare const MB_DEFAULT_INTER_FRAME_TIMEOUT: number;
export declare const MB_DEFAULT_MBAP_INTER_FRAME_TIMEOUT: number;
export declare const MB_DEFAULT_RD_TIMEOUT: number;
export declare const MB_DEFAULT_MBAP_RD_TIMEOUT: number;
export declare const MB_DEFAULT_WR_TIMEOUT: number;
export declare const MB_DEFAULT_MBAP_WR_TIMEOUT: number;
export declare const MB_DEFAULT_CONNECT_TIMEOUT: number;
export declare const MB_CLOSE_TIMEOUT: number;
export declare function mbMinMaxTimeout(value: number): number;
export declare function mbMinMaxFrameTimeout(value: number): number;
export interface MBClientInterface {
    fetch<T extends MbCmdInterface>(cmd: T): Promise<T>;
    fetch<T extends MbCmdInterface>(cmd: T, rdTimeout?: number): Promise<T>;
    fetch<T extends MbCmdInterface>(cmd: T, timeout?: {
        rdTimeout?: number;
        wrTimeout?: number;
        interFrameTimeout?: number;
    }): Promise<T>;
    /**
     *  Create a command execution query.
     *  Several queries can be created that will be executed sequentially or in parallel depending on the class type.
     *  @template T
     *  @param {T} cmd Class of a specific command
     *  @param { { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number } [timeout] If this is a number then it is a rdTimeout
     *            @see import(./MBClients.js) For class specific timeouts
     *  @raturn {Promise<T>}
     *  @throws {MBError}
     *
    */
    fetch<T extends MbCmdInterface>(cmd: T, timeout?: {
        rdTimeout?: number;
        wrTimeout?: number;
        interFrameTimeout?: number;
    } | number): Promise<T>;
    /**
     * Close all queue requests
     * Call any time
     * Never reject
     * @param <boolean> sync - true wait for all requests to complete
    */
    close(sync?: boolean): Promise<void>;
    /**
     * Close all queue requests and answer reject to all queries
     * Call any time
     * Never reject
     * @param <boolean> sync - true wait for all requests to complete
    */
    destroy(sync?: boolean): Promise<void>;
    /**
     * Never reject
    */
    readonly closed: Promise<boolean>;
}
