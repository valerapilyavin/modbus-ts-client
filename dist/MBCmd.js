import { MBPacket } from "./MBPacket.js";
import { MBError } from "./MBErrors.js";
import { BBPacker } from "byte-bit-packer";
export { MBPacket };
const MB_MAX_INTEGER = 0xFFFF_FFFF;
export class MBCmdBase {
    constructor(deviceID, allowZerroID, functionCode, className) {
        this.$className = className;
        this.$allowZerroID = allowZerroID;
        this.deviceID = deviceID;
        this.$functionCode = MBError.valueIChecker(functionCode, { min: 0, max: 127 }, "functionCode", { type: 'cmd', title: "Input parameter error", className: this.constructor.name });
    }
    checkI(value, valueName, range, title) {
        if (typeof title == 'string') {
            return MBError.valueIChecker(value, range, valueName, { type: 'cmd', title: title, className: this.$className, FC: this.functionCode });
        }
        return MBError.valueIChecker(value, range, valueName, { type: 'cmd', title: "Input parameter error", className: this.$className, FC: this.functionCode });
    }
    set deviceID(addr) {
        addr = MBError.valueIChecker(addr, { min: 0, max: MBPacket.MAX_ADDRESS }, "deviceID", { type: 'cmd', title: "Input parameter error", className: this.constructor.name });
        if (this.$allowZerroID == false) {
            if (addr == 0)
                throw new MBError({ type: 'cmd', title: "Zerro deviceID is not allowed", className: this.constructor.name });
        }
        this.$deviceAddress = addr;
    }
    get deviceID() {
        return this.$deviceAddress;
    }
    get functionCode() {
        return this.$functionCode;
    }
    rxHelper(packet, MBAP) {
        if (this.$responseDataSize < 0)
            return false;
        const rxSize = packet.getPushedSize(MBAP);
        const responsePacketSize = (MBAP) ? (this.$responseDataSize + MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN) : (this.$responseDataSize + MBPacket.MIN_PACKET_LEN);
        if (rxSize < responsePacketSize) {
            const errPacketSize = (MBAP) ? (MBPacket.MBAP_ERR_PACKET_LEN) : (MBPacket.ERR_PACKET_LEN);
            if (rxSize == errPacketSize) {
                const fc = packet.functionCode;
                if (fc.error) {
                    if ((fc.functionCode == this.$functionCode) && (packet.address == this.$deviceAddress)) {
                        return true;
                    }
                }
            }
            return false;
        }
        return true;
    }
    hexValue(value) {
        return `0x${value.toString(16)}`;
    }
    validateInputPacketLenRange(packetSize, MBAP) {
        if (MBAP == false) {
            packetSize = this.checkI(packetSize, "packetSize", { min: MBPacket.MIN_PACKET_LEN, max: MBPacket.MAX_PACKET_LEN }, "Received packet size error");
            return packetSize - MBPacket.MIN_PACKET_LEN;
        }
        packetSize = this.checkI(packetSize, "packetSize", { min: MBPacket.MBAP_MIN_PACKET_LEN, max: MBPacket.MBAP_MAX_PACKET_LEN }, "Received packet size error");
        return packetSize - MBPacket.MBAP_MIN_PACKET_LEN;
    }
    validateDeviceAddress(addr) {
        if (addr != this.$deviceAddress) {
            throw this.errCmd({ title: "Reply from another address", detail: `deviceID = ${addr}` });
        }
    }
    setResponseDataSize(dataSize) {
        this.$responseDataSize = dataSize;
    }
    validateResponseDataSize(dataSize) {
        if (this.$responseDataSize < 0) {
            return;
        }
        if (this.$responseDataSize != dataSize) {
            throw this.errCmd({ title: "Received packet data size error", detail: `expectedSize=${this.$responseDataSize},receivedSize=${dataSize}` });
        }
    }
    validateCrc(packet, dataSize, MBAP) {
        if (MBAP == true)
            return;
        let crc;
        crc = packet.getCrc(dataSize);
        if (crc.result == false) {
            throw this.errCmd({ title: "CRC error", detail: `crcLo=${this.hexValue(crc.packetCrcLo)},crcHi=${this.hexValue(crc.packetCrcHi)},
            computedCrcLo=${this.hexValue(crc.computeCrcLo)},computedCrcHi=${this.hexValue(crc.computeCrcHi)}` });
        }
    }
    setCrc(packet, dataSize, MBAP) {
        if (MBAP == true)
            return;
        packet.setCrc(dataSize);
    }
    validateFunctionCode(packet, dataSize) {
        if (dataSize > 0) {
            const fc = packet.functionCode;
            if (fc.error) {
                const _errorCode = packet.errorCode;
                if (dataSize != 1) {
                    throw this.errCmd({ title: "The device responded with an error code but the data size was incorrect", detail: `errorCode=${_errorCode},dataSize=${dataSize}` });
                }
                if (fc.functionCode != this.$functionCode) {
                    throw this.errCmd({ title: "The device responded with an error code but the function code was incorrect", detail: `errorCode=${_errorCode},functionCode=${fc.functionCode}` });
                }
                throw new MBError({ type: 'error', title: "The device responded with an error code", EC: _errorCode, detail: `errorCode=${_errorCode}` });
            }
            if (fc.functionCode != this.$functionCode) {
                throw this.errCmd({ title: "The device responded with an invalid function code", detail: `functionCode=${fc.functionCode}` });
            }
        }
    }
    errCmd(value) {
        return new MBError({ type: 'cmd', title: value.title,
            detail: value.detail, className: this.$className, FC: this.functionCode });
    }
    $allowZerroID = false;
    $deviceAddress = 1;
    $responseDataSize = -1;
    $functionCode = 0;
    $className;
}
export class MBCmdAddressBase extends MBCmdBase {
    constructor(deviceID, allowZerroID, functionCode, className) {
        super(deviceID, allowZerroID, functionCode, className);
    }
    validateRegisterAddress(registerAddress, count, countRange) {
        registerAddress = this.checkI(registerAddress, "registerAddress", { min: 0, max: 0xFFFF });
        count = this.checkI(count, "count", { min: 0, max: MB_MAX_INTEGER });
        if (typeof countRange == 'object') {
            const _max = this.checkI(countRange.max, "quontiy.max", { min: 0, max: MB_MAX_INTEGER });
            const _min = this.checkI(countRange.min, "quontiy.min", { min: 0, max: MB_MAX_INTEGER });
            if (count > _max) {
                throw this.errCmd({ title: "Input parameter error", detail: `quontiy > ${_max},quontiy=${count}` });
            }
            if (count < _min) {
                throw this.errCmd({ title: "Input parameter error", detail: `quontiy < ${_min},quontiy=${count}` });
            }
        }
        else {
            if (count == 0) {
                throw this.errCmd({ title: "Input parameter error", detail: "quontiy=0" });
            }
        }
        if ((registerAddress + count) > (0xFFFF + 1)) {
            throw this.errCmd({ title: "Input parameter error", detail: `addressRange > 0xFFFF,address=${registerAddress},quontiy=${count}` });
        }
        return { registerAddress: registerAddress, count: count };
    }
    setRegisterAddress(registerAddress, count, countRange) {
        ({ registerAddress: this.$registerAddress, count: this.$quantityOfReqisters } = this.validateRegisterAddress(registerAddress, count, countRange));
    }
    get registerAddress() {
        return this.$registerAddress;
    }
    get quantityOfReqisters() {
        return this.$quantityOfReqisters;
    }
    $registerAddress = 0;
    $quantityOfReqisters = 0;
}
class MBReadDiscreteBase extends MBCmdAddressBase {
    static MAX_QUANTITY = 2000;
    static MIN_QUANTITY = 1;
    constructor(deviceID, data, functionCode, className) {
        super(deviceID, false, functionCode, className);
        this.setup(data);
    }
    setup(data) {
        this.setRegisterAddress(data.address, data.quantity, { min: MBReadDiscreteBase.MIN_QUANTITY, max: MBReadDiscreteBase.MAX_QUANTITY });
    }
    get value() {
        return this.$discrete;
    }
    getTxBuffer(packet, MBAP) {
        const dataSize = 4;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, this.quantityOfReqisters);
        this.setCrc(packet, dataSize, MBAP);
        this.$contextNItems = MBPacket.nBits2nBytes(this.quantityOfReqisters);
        this.setResponseDataSize(this.$contextNItems + 1);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeNItems = packet.readByte(0);
        if (resposeNItems != this.$contextNItems) {
            throw this.errCmd({ title: "The device responded with an invalid byte count field", detail: `expectedNItems=${this.$contextNItems},receivedNItems=${resposeNItems}` });
        }
        this.$discrete = packet.readBits(1, this.quantityOfReqisters);
    }
    $discrete = [];
    $contextNItems = 0;
}
;
export class MBReadCoilsX01 extends MBReadDiscreteBase {
    static MAX_QUANTITY = MBReadDiscreteBase.MAX_QUANTITY;
    static MIN_QUANTITY = MBReadDiscreteBase.MIN_QUANTITY;
    constructor(deviceID, data) {
        super(deviceID, data, 0x01, "MBReadCoilsX01");
    }
}
;
export class MBReadDiscreteInputsX02 extends MBReadDiscreteBase {
    static MAX_QUANTITY = MBReadDiscreteBase.MAX_QUANTITY;
    static MIN_QUANTITY = MBReadDiscreteBase.MIN_QUANTITY;
    constructor(deviceID, data) {
        super(deviceID, data, 0x02, "MBReadDiscreteInputsX02");
    }
}
;
class MBReadRegisterBase extends MBCmdAddressBase {
    static MAX_QUANTITY = 125;
    static MIN_QUANTITY = 1;
    constructor(deviceID, data, functionCode, className) {
        super(deviceID, false, functionCode, className);
        this.setup(data);
    }
    setup(data) {
        this.setRegisterAddress(data.address, data.quantity, { min: MBReadRegisterBase.MIN_QUANTITY, max: MBReadRegisterBase.MAX_QUANTITY });
    }
    get value() {
        return this.$registers.readArrU16(0);
    }
    get bufferValue() {
        return this.$registers;
    }
    getTxBuffer(packet, MBAP) {
        const dataSize = 4;
        const num = this.quantityOfReqisters;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, num);
        this.setCrc(packet, dataSize, MBAP);
        this.$contextNItems = num * 2;
        this.setResponseDataSize(this.$contextNItems + 1);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeNItems = packet.readByte(0);
        if (resposeNItems != this.$contextNItems) {
            throw this.errCmd({ title: "The device responded with an invalid byte count field", detail: `expectedNItems=${this.$contextNItems},receivedNItems=${resposeNItems}` });
        }
        this.$registers.arrayBuffer = packet.read16Buffer(1, this.quantityOfReqisters);
    }
    $registers = MBPacket.buildBuffer(0);
    $contextNItems = 0;
}
;
export class MBReadHoldingRegistersX03 extends MBReadRegisterBase {
    static MAX_QUANTITY = MBReadRegisterBase.MAX_QUANTITY;
    static MIN_QUANTITY = MBReadRegisterBase.MIN_QUANTITY;
    constructor(deviceID, data) {
        super(deviceID, data, 0x03, "MBReadHoldingRegistersX03");
    }
}
;
export class MBReadInputRegistersX04 extends MBReadRegisterBase {
    static MAX_QUANTITY = MBReadRegisterBase.MAX_QUANTITY;
    static MIN_QUANTITY = MBReadRegisterBase.MIN_QUANTITY;
    constructor(deviceID, data) {
        super(deviceID, data, 0x04, "MBReadInputRegistersX04");
    }
}
;
export class MBWriteSingleCoilX05 extends MBCmdAddressBase {
    constructor(deviceID, data) {
        super(deviceID, true, 0x05, "MBWriteSingleCoilX05");
        this.setup(data);
    }
    setup(data) {
        this.setRegisterAddress(data.address, 1);
        this.$value = data.value;
    }
    set value(value) {
        this.$value = value;
    }
    getTxBuffer(packet, MBAP) {
        const dataSize = 4;
        const value = this.$value ? 0xFF00 : 0x0000;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, value);
        this.setCrc(packet, dataSize, MBAP);
        this.$contextValue = value;
        this.setResponseDataSize(4);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeCoilAddress = packet.readWord(0);
        const responseValue = packet.readWord(2);
        if (resposeCoilAddress != this.registerAddress) {
            throw this.errCmd({ title: "The device responded with an invalid coil address field",
                detail: `expectedCoilAddress=${this.hexValue(this.registerAddress)},
            receivedCoilAddress=${this.hexValue(resposeCoilAddress)}` });
        }
        if (responseValue != this.$contextValue) {
            throw this.errCmd({ title: "The device responded with an invalid value field",
                detail: `expectedValue=${this.hexValue(this.$contextValue)},
             receivedValue=${this.hexValue(responseValue)}` });
        }
    }
    $value = false;
    $contextValue = 0;
}
;
export class MBWriteSingleRegisterX06 extends MBCmdAddressBase {
    constructor(deviceID, data) {
        super(deviceID, true, 0x06, "MBWriteSingleRegisterX06");
        this.setup(data);
    }
    setup(data) {
        this.setRegisterAddress(data.address, 1);
        this.$value = data.value;
    }
    getTxBuffer(packet, MBAP) {
        const dataSize = 4;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, this.$value);
        this.setCrc(packet, dataSize, MBAP);
        this.setResponseDataSize(4);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeRegisterAddress = packet.readWord(0);
        const responseValue = packet.readWord(2);
        if (resposeRegisterAddress != this.registerAddress) {
            throw this.errCmd({ title: "The device responded with an invalid register address field",
                detail: `expectedRegisterAddress=${this.hexValue(this.registerAddress)},
            receivedRegisterAddress=${this.hexValue(resposeRegisterAddress)}` });
        }
        if (responseValue != this.$value) {
            throw this.errCmd({ title: "The device responded with an invalid value field",
                detail: `expectedValue=${this.hexValue(this.$value)},
             receivedValue=${this.hexValue(responseValue)}` });
        }
    }
    $value = 0;
}
;
export class MBWriteMultipleCoilsX0F extends MBCmdAddressBase {
    static MAX_QUONTITY = 1968;
    static MIN_QUONTITY = 1;
    constructor(deviceID, data) {
        super(deviceID, true, 0x0F, "MBWriteMultipleCoilsX0F");
        this.setup(data);
    }
    setup(data) {
        this.setRegisterAddress(data.address, data.value.length, { min: MBWriteMultipleCoilsX0F.MIN_QUONTITY, max: MBWriteMultipleCoilsX0F.MAX_QUONTITY });
        this.$value = data.value;
    }
    getTxBuffer(packet, MBAP) {
        const nBytes = BBPacker.nBits2nBytes(this.quantityOfReqisters);
        const dataSize = nBytes + 5;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, this.quantityOfReqisters);
        packet.writeByte(4, nBytes);
        packet.writeBits(5, this.$value);
        this.setCrc(packet, dataSize, MBAP);
        this.setResponseDataSize(4);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeAddress = packet.readWord(0);
        const responseQuantity = packet.readWord(2);
        if (resposeAddress != this.registerAddress) {
            throw this.errCmd({ title: "The device responded with an invalid register address field",
                detail: `expectedRegisterAddress=${this.hexValue(this.registerAddress)},
            receivedRegisterAddress=${this.hexValue(resposeAddress)}` });
        }
        if (responseQuantity != this.quantityOfReqisters) {
            throw this.errCmd({ title: "The device responded with an invalid quantity field",
                detail: `expectedQuantity=${this.hexValue(this.quantityOfReqisters)},
             receivedQuantity=${this.hexValue(responseQuantity)}` });
        }
    }
    $value = [];
}
;
export class MBWriteMultipleRegistersX10 extends MBCmdAddressBase {
    static MAX_QUONTITY = 123;
    static MIN_QUONTITY = 1;
    constructor(deviceID, data) {
        super(deviceID, true, 0x10, "MBWriteMultipleRegistersX10");
        this.setup(data);
    }
    setup(data) {
        let _quantity = 0;
        if (data.value instanceof BBPacker) {
            _quantity = data.value.getNumber16();
        }
        else {
            _quantity = data.value.length;
        }
        this.setRegisterAddress(data.address, _quantity, { min: MBWriteMultipleRegistersX10.MIN_QUONTITY, max: MBWriteMultipleRegistersX10.MAX_QUONTITY });
        if (data.value instanceof BBPacker) {
            this.$value = data.value;
        }
        else {
            this.$value.createArrayBuffer(data.value.length * BBPacker.SIZE16);
            this.$value.writeArrU16(0, data.value);
        }
    }
    getTxBuffer(packet, MBAP) {
        const nBytes = this.quantityOfReqisters * 2;
        const dataSize = nBytes + 5;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, this.quantityOfReqisters);
        packet.writeByte(4, nBytes);
        packet.writeBuffer(5, this.$value.arrayBuffer);
        this.setCrc(packet, dataSize, MBAP);
        this.setResponseDataSize(4);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeAddress = packet.readWord(0);
        const responseQuantity = packet.readWord(2);
        if (resposeAddress != this.registerAddress) {
            throw this.errCmd({ title: "The device responded with an invalid register address field",
                detail: `expectedRegisterAddress=${this.hexValue(this.registerAddress)},
            receivedRegisterAddress=${this.hexValue(resposeAddress)}` });
        }
        if (responseQuantity != this.quantityOfReqisters) {
            throw this.errCmd({ title: "The device responded with an invalid quantity field",
                detail: `expectedQuantity=${this.hexValue(this.quantityOfReqisters)},
             receivedQuantity=${this.hexValue(responseQuantity)}` });
        }
    }
    $value = MBPacket.buildBuffer(0);
}
;
export class MBMaskWriteRegisterX16 extends MBCmdAddressBase {
    constructor(deviceID, data) {
        super(deviceID, true, 0x16, "MBMaskWriteRegisterX16");
        this.setup(data);
    }
    setup(data) {
        this.setRegisterAddress(data.address, 1);
        this.$andMask = this.checkI(data.andMask, "andMask", { min: 0, max: 0xFFFF });
        this.$orMask = this.checkI(data.orMask, "orMask", { min: 0, max: 0xFFFF });
    }
    getTxBuffer(packet, MBAP) {
        const dataSize = 6;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.registerAddress);
        packet.writeWord(2, this.$andMask);
        packet.writeWord(4, this.$orMask);
        this.setCrc(packet, dataSize, MBAP);
        this.setResponseDataSize(6);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const resposeRegisterAddress = packet.readWord(0);
        const responseAndMask = packet.readWord(2);
        const responseOrMask = packet.readWord(4);
        if (resposeRegisterAddress != this.registerAddress) {
            throw this.errCmd({ title: "The device responded with an invalid register address field",
                detail: `expectedRegisterAddress=${this.hexValue(this.registerAddress)},
             receivedRegisterAddress=${this.hexValue(resposeRegisterAddress)}` });
        }
        if (responseAndMask != this.$andMask) {
            throw this.errCmd({ title: "The device responded with an invalid and mask field",
                detail: `expectedAndMask=${this.hexValue(this.$andMask)},
             receivedAndMask=${this.hexValue(responseAndMask)}` });
        }
        if (responseOrMask != this.$orMask) {
            throw this.errCmd({ title: "The device responded with an invalid or mask field",
                detail: `expectedOrMask=${this.hexValue(this.$orMask)},
             receivedOrMask=${this.hexValue(responseOrMask)}` });
        }
    }
    $andMask = 0;
    $orMask = 0;
}
;
;
export class MBReadWriteMultipleRegistersX17 extends MBCmdAddressBase {
    static MAX_RD_QUONTITY = 125;
    static MIN_RD_QUONTITY = 1;
    static MAX_WR_QUONTITY = 121;
    static MIN_WR_QUONTITY = 1;
    constructor(deviceID, data) {
        super(deviceID, false, 0x17, "MBReadWriteMultipleRegistersX17");
        this.setup(data);
    }
    setup(data) {
        let _wrQuantity = 0;
        if (data.wrValue instanceof BBPacker) {
            _wrQuantity = data.wrValue.getNumber16();
        }
        else {
            _wrQuantity = data.wrValue.length;
        }
        this.setRegisterAddress(data.wrAddress, _wrQuantity, { min: MBReadWriteMultipleRegistersX17.MIN_WR_QUONTITY, max: MBReadWriteMultipleRegistersX17.MAX_WR_QUONTITY });
        ({ registerAddress: this.$rdRegisterAddress, count: this.$rdQuantity } = this.validateRegisterAddress(data.rdAddress, data.rdQuantity, { min: MBReadWriteMultipleRegistersX17.MIN_RD_QUONTITY, max: MBReadWriteMultipleRegistersX17.MAX_RD_QUONTITY }));
        if (data.wrValue instanceof BBPacker) {
            this.$wrValue = data.wrValue;
        }
        else {
            this.$wrValue.createArrayBuffer(data.wrValue.length * BBPacker.SIZE16);
            this.$wrValue.writeArrU16(0, data.wrValue);
        }
    }
    get value() {
        return this.$rdValue.readArrU16(0);
    }
    get bufferValue() {
        return this.$rdValue;
    }
    getTxBuffer(packet, MBAP) {
        const wrRegisterBytes = this.$wrQuantity * 2;
        const dataSize = wrRegisterBytes + 9;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(0, this.$rdRegisterAddress);
        packet.writeWord(2, this.$rdQuantity);
        packet.writeWord(4, this.$wrRegisterAddress);
        packet.writeWord(6, this.$wrQuantity);
        packet.writeByte(8, wrRegisterBytes);
        packet.writeBuffer(9, this.$wrValue.arrayBuffer);
        this.setCrc(packet, dataSize, MBAP);
        this.$contextQuantity = this.$rdQuantity * 2;
        this.setResponseDataSize(this.$contextQuantity + 1);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        this.validateFunctionCode(packet, dataSize);
        this.validateResponseDataSize(dataSize);
        const responseQuantity = packet.readByte(0);
        if (responseQuantity != this.$contextQuantity) {
            throw this.errCmd({ title: "The device responded with an invalid quantity field",
                detail: `expectedQuantity=${this.hexValue(this.$contextQuantity)},
             receivedQuantity=${this.hexValue(responseQuantity)}` });
        }
        this.$rdValue.arrayBuffer = packet.read16Buffer(1, this.$rdQuantity);
    }
    get $wrQuantity() {
        return this.quantityOfReqisters;
    }
    get $wrRegisterAddress() {
        return this.registerAddress;
    }
    $rdValue = MBPacket.buildBuffer(0);
    $wrValue = MBPacket.buildBuffer(0);
    $rdQuantity = 0;
    $rdRegisterAddress = 0;
    $contextQuantity = 0;
}
;
;
export class MBRaw extends MBCmdBase {
    constructor(deviceID, data) {
        super(deviceID, true, data.functionCode, "MBRaw");
        this.setup(data);
    }
    setup(data) {
        this.$wrData = data.value;
        if (typeof data.rdFunctionCode == 'number') {
            this.$rdFunctionCode = data.rdFunctionCode;
        }
        else {
            this.$rdFunctionCode = this.functionCode;
        }
        if (typeof data.checkErrorAsk == 'boolean') {
            this.$checkErrorAsk = data.checkErrorAsk;
        }
        else {
            this.$checkErrorAsk = true;
        }
        if (typeof data.rxDataSize == 'number') {
            this.setResponseDataSize(data.rxDataSize);
        }
        else {
            this.setResponseDataSize(-1);
        }
    }
    get functionCodeRaw() {
        return this.$functionCodeRaw;
    }
    get bufferValue() {
        return this.$rdData;
    }
    getTxBuffer(packet, MBAP) {
        const dataSize = this.$wrData.arrayBufferSize;
        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeBuffer(0, this.$wrData.arrayBuffer);
        this.setCrc(packet, dataSize, MBAP);
        return packet.getTxPacket(dataSize, MBAP);
    }
    setRxBuffer(packet, MBAP) {
        const dataSize = this.validateInputPacketLenRange(packet.getPushedSize(MBAP), MBAP);
        this.validateCrc(packet, dataSize, MBAP);
        this.validateDeviceAddress(packet.address);
        let fc;
        fc = packet.functionCode;
        this.$functionCodeRaw = fc.byte;
        if (this.$checkErrorAsk) {
            if (fc.error) {
                const _errorCode = packet.errorCode;
                if (this.$rdFunctionCode >= 0) {
                    if (fc.functionCode != this.$rdFunctionCode) {
                        throw this.errCmd({ title: "The device responded with an error code but the function code was incorrect", detail: `errorCode=${_errorCode},functionCode=${fc.functionCode}` });
                    }
                }
                throw new MBError({ type: 'error', title: "The device responded with an error code", EC: _errorCode, detail: `errorCode=${_errorCode}` });
            }
        }
        if (this.$rdFunctionCode >= 0) {
            if (fc.functionCode != this.$rdFunctionCode) {
                throw this.errCmd({ title: "The device responded with an invalid function code", detail: `functionCode=${fc.functionCode}` });
            }
        }
        this.validateResponseDataSize(dataSize);
        this.$rdData.arrayBuffer = packet.read8Buffer(0, dataSize);
    }
    $wrData = MBPacket.buildBuffer(0);
    $rdData = MBPacket.buildBuffer(0);
    $rdFunctionCode = 0;
    $functionCodeRaw = 0;
    $checkErrorAsk = true;
}
;
