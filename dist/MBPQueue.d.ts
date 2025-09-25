export declare class MBPQueue {
    add<T>(sync: boolean, operation: () => Promise<T>): Promise<T>;
    addSync<T>(operation: () => Promise<T>): Promise<T>;
    addASync<T>(operation: () => Promise<T>): Promise<T>;
    private queue;
}
