export class MBError extends Error {
    constructor(value) {
        super(value.title);
        this.type = value.type;
        if (typeof value.detail == 'string') {
            this.detail = value.detail;
        }
        if (typeof value.className == 'string') {
            this.className = value.className;
        }
        if (typeof value.FC == 'number') {
            if (value.FC >= 0) {
                this.functionCode = value.FC.toString();
            }
        }
        if (typeof value.EC == 'number') {
            if (value.EC >= 0) {
                this.errorCode = value.EC.toString();
            }
        }
        if (typeof value.DI == 'number') {
            if (value.DI >= 0) {
                this.deviceID = value.DI.toString();
            }
        }
        if (typeof value.lineType == 'string') {
            this.lineType = value.lineType;
        }
    }
    static valueIChecker(value, valueRange, valueName, errorMessage) {
        value = Math.floor(value);
        if (value < valueRange.min) {
            throw new MBError({ type: errorMessage.type,
                title: errorMessage.title,
                className: errorMessage.className,
                FC: errorMessage.FC,
                detail: `${valueName} < ${valueRange.min} , ${valueName}=${value}`,
                lineType: errorMessage.lineType,
                DI: errorMessage.DI
            });
        }
        if (value > valueRange.max) {
            throw new MBError({ type: errorMessage.type,
                title: errorMessage.title,
                className: errorMessage.className,
                FC: errorMessage.FC,
                detail: `${valueName} > ${valueRange.max} , ${valueName}=${value}`,
                lineType: errorMessage.lineType,
                DI: errorMessage.DI
            });
        }
        return value;
    }
    static message(error) {
        if (error instanceof Error) {
            return error.message;
        }
        return 'Unknown Error instance';
    }
    add(errorMessage) {
        if (this.lineType == '') {
            if (typeof errorMessage.lineType == 'string') {
                this.lineType = errorMessage.lineType;
            }
        }
        if (this.functionCode == '') {
            if (typeof errorMessage.FC == 'number') {
                if (errorMessage.FC >= 0) {
                    this.functionCode = errorMessage.FC.toString();
                }
            }
        }
        if (this.errorCode == '') {
            if (typeof errorMessage.EC == 'number') {
                if (errorMessage.EC >= 0) {
                    this.errorCode = errorMessage.EC.toString();
                }
            }
        }
        if (this.deviceID == '') {
            if (typeof errorMessage.DI == 'number') {
                if (errorMessage.DI >= 0) {
                    this.deviceID = errorMessage.DI.toString();
                }
            }
        }
        if (this.detail == '') {
            if (typeof errorMessage.detail == 'string') {
                this.detail = errorMessage.detail;
            }
        }
        if (this.className == '') {
            if (typeof errorMessage.className == 'string') {
                this.className = errorMessage.className;
            }
        }
    }
    static add(error, errorMessage) {
        if (error instanceof MBError) {
            error.add(errorMessage);
            return error;
        }
        return new MBError({ type: errorMessage.type,
            title: errorMessage.title,
            className: errorMessage.className,
            FC: errorMessage.FC,
            detail: MBError.message(error),
            lineType: errorMessage.lineType,
            DI: errorMessage.DI
        });
    }
    type;
    lineType = '';
    functionCode = '';
    detail = '';
    className = '';
    errorCode = '';
    deviceID = '';
}
