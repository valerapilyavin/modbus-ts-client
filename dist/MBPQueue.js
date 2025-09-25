export class MBPQueue {
    add(sync, operation) {
        if (sync == true) {
            return this.addSync(operation);
        }
        return this.addASync(operation);
    }
    addSync(operation) {
        return new Promise((resolve, reject) => {
            this.queue = this.queue
                .then(operation)
                .then(resolve, reject);
        });
    }
    addASync(operation) {
        let promise;
        this.queue = this.queue.then(() => { return promise; })
            .then(() => { return {}; }, () => { return {}; });
        try {
            promise = operation();
        }
        catch (err) {
            promise = Promise.reject(err);
        }
        return promise;
    }
    queue = Promise.resolve();
}
