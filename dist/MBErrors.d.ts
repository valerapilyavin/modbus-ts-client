export declare namespace MBError {
    type LineType = 'UDP' | 'TCP' | 'COM' | '';
    /**
     *  cmd      - command parsing error
     *  line     - communication error
     *  timeout  - timeout error
     *  error    - the device responded with an error code
     */
    type Type = 'cmd' | 'line' | 'timeout' | 'error';
    type CArg = {
        type: MBError.Type;
        title: string;
        detail?: string;
        className?: string;
        FC?: number;
        lineType?: MBError.LineType;
        EC?: number;
        DI?: number;
    };
}
export declare class MBError extends Error {
    constructor(value: MBError.CArg);
    static valueIChecker(value: number, valueRange: {
        min: number;
        max: number;
    }, valueName: string, errorMessage: MBError.CArg): number;
    static message(error: Error): string;
    add(errorMessage: MBError.CArg): void;
    static add(error: Error, errorMessage: MBError.CArg): MBError;
    type: MBError.Type;
    lineType: MBError.LineType;
    functionCode: string;
    detail: string;
    className: string;
    /**
     * Device error code
     */
    errorCode: string;
    deviceID: string;
}
