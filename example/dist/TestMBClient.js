var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { MBClient } from "../../dist/MBClient.js";
import { MBReadHoldingRegistersX03, MBReadCoilsX01, MBReadDiscreteInputsX02, MBReadInputRegistersX04, MBWriteSingleCoilX05, MBWriteSingleRegisterX06, MBWriteMultipleCoilsX0F, MBWriteMultipleRegistersX10, MBMaskWriteRegisterX16, MBReadWriteMultipleRegistersX17, MBRaw } from "../../dist/MBCmd.js";
import { BBPacker } from "byte-bit-packer";
const deviceID = 2;
const registerAddress = 1;
const registerQuantity = 2;
const _if = MBClient.create({ type: "Serial", port: "COM7", baud: 57600 });
function testWriteMultipleRegistersX10(value0, value1) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            value: [value0, value1]
        };
        return _if.fetch(new MBWriteMultipleRegistersX10(deviceID, data));
    });
}
function testMBReadHoldingRegistersX03(value0, value1) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: registerQuantity
        };
        const res = yield _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
        if (res.value.length != 2) {
            throw new Error("testMBReadHoldingRegistersX03() res.value.length");
        }
        if (res.value[0] != value0) {
            throw new Error("testMBReadHoldingRegistersX03() res.value[0] != 0xfaf1");
        }
        if (res.value[1] != value1) {
            throw new Error("testMBReadHoldingRegistersX03() res.value[0] != 0xfaf1");
        }
    });
}
function testMBReadInputRegistersX04(value0, value1) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: registerQuantity
        };
        const res = yield _if.fetch(new MBReadInputRegistersX04(deviceID, data));
        if (res.value.length != 2) {
            throw new Error("testMBReadHoldingRegistersX03() res.value.length");
        }
        if (res.value[0] != value0) {
            throw new Error(`testMBReadInputRegistersX04() res.value[0] = 0b${res.value[0].toString(2).padStart(16, '0')} 
                   value0 = 0b${value0.toString(2).padStart(16, '0')}`);
        }
        if (res.value[1] != value1) {
            throw new Error(`testMBReadInputRegistersX04() res.value[1] = 0b${res.value[1].toString(2).padStart(16, '0')} 
                   value0 = 0b${value1.toString(2).padStart(16, '0')}`);
        }
    });
}
function testMBWriteSingleRegisterX06(value0, value1) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            value: value0
        };
        yield _if.fetch(new MBWriteSingleRegisterX06(deviceID, data));
        data.address += 1;
        data.value = value1;
        yield _if.fetch(new MBWriteSingleRegisterX06(deviceID, data));
    });
}
function testMBWriteSingleCoilX05(value0, value1, value2) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            value: value0
        };
        yield _if.fetch(new MBWriteSingleCoilX05(deviceID, data));
        data.address += 1;
        data.value = value1;
        yield _if.fetch(new MBWriteSingleCoilX05(deviceID, data));
        data.address += 1;
        data.value = value2;
        yield _if.fetch(new MBWriteSingleCoilX05(deviceID, data));
    });
}
function testMBReadDiscreteInputsX02(value0, value1, value2) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: 3
        };
        const res = yield _if.fetch(new MBReadDiscreteInputsX02(deviceID, data));
        if (res.value.length != 3) {
            throw new Error("testMBReadDiscreteInputsX02() res.value.length");
        }
        if (res.value[0] != value0) {
            throw new Error("testMBReadDiscreteInputsX02() res.value[0] != ");
        }
        if (res.value[1] != value1) {
            throw new Error("testMBReadDiscreteInputsX02() res.value[1] != ");
        }
        if (res.value[2] != value2) {
            throw new Error("testMBReadDiscreteInputsX02() res.value[2] != ");
        }
    });
}
function testMBReadCoilsX01(value0, value1, value2) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: 3
        };
        const res = yield _if.fetch(new MBReadCoilsX01(deviceID, data));
        if (res.value.length != 3) {
            throw new Error("testMBReadCoilsX01() res.value.length");
        }
        if (res.value[0] != value0) {
            throw new Error("testMBReadCoilsX01() res.value[0] != ");
        }
        if (res.value[1] != value1) {
            throw new Error("testMBReadCoilsX01() res.value[1] != ");
        }
        if (res.value[2] != value2) {
            throw new Error("testMBReadCoilsX01() res.value[2] != ");
        }
    });
}
function testMBWriteMultipleCoilsX0F(value0, value1, value2) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            value: [value0, value1, value2]
        };
        yield _if.fetch(new MBWriteMultipleCoilsX0F(deviceID, data));
    });
}
function testMBReadWriteMultipleRegistersX17(value0, value1) {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            wrValue: [value0, value1],
            rdQuantity: 2,
            wrAddress: registerAddress,
            rdAddress: registerAddress
        };
        const res = yield _if.fetch(new MBReadWriteMultipleRegistersX17(deviceID, data));
        if (res.value.length != 2) {
            throw new Error("testMBReadWriteMultipleRegistersX17() res.value.length");
        }
        if (res.value[0] != value0) {
            throw new Error(`testMBReadWriteMultipleRegistersX17() res.value[0] != ${res.value[0].toString(16).padStart(2, '0')}`);
        }
        if (res.value[1] != value1) {
            throw new Error(`testMBReadWriteMultipleRegistersX17() res.value[1] != ${res.value[1].toString(16).padStart(2, '0')}`);
        }
    });
}
function testMBMaskWriteRegisterX16() {
    return __awaiter(this, void 0, void 0, function* () {
        yield testWriteMultipleRegistersX10(7, 0);
        const data = {
            address: registerAddress,
            andMask: 0x0000,
            orMask: 6
        };
        yield _if.fetch(new MBMaskWriteRegisterX16(deviceID, data));
        yield testMBReadInputRegistersX04(6, 0);
        yield testWriteMultipleRegistersX10(7, 0);
        data.orMask = 0;
        data.andMask = 3;
        yield _if.fetch(new MBMaskWriteRegisterX16(deviceID, data));
        yield testMBReadInputRegistersX04(3, 0);
    });
}
function testUserX11() {
    return __awaiter(this, void 0, void 0, function* () {
        const value = new Array(125);
        for (let i = 0; i < value.length; i++) {
            value[i] = i;
        }
        const wrPacker = new BBPacker((125 * 2) + 1, { littleEndian: false });
        wrPacker.writeU8(0, 125);
        wrPacker.writeArrU16(1, value);
        const data = {
            functionCode: 0x11,
            value: wrPacker,
            rxDataSize: wrPacker.arrayBufferSize,
        };
        const rx = yield _if.fetch(new MBRaw(deviceID, data));
        const rdPacker = rx.bufferValue;
        if (rdPacker.arrayBufferSize != wrPacker.arrayBufferSize) {
            throw new Error('rdPacker.arrayBufferSize != wrPacker.arrayBufferSize');
        }
        const rxSize = rdPacker.readU8(0);
        if (rxSize != 125) {
            throw new Error(`rxSize = ${rxSize}`);
        }
        rdPacker.index = 1;
        for (let i = 0; i < value.length; i++) {
            const v = rdPacker.getU16();
            if (v != i) {
                throw new Error(`${v} != ${i}`);
            }
        }
    });
}
function test() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield testWriteMultipleRegistersX10(0xAF01, 0xAF02);
            console.log("testWriteMultipleRegistersX10() OK !!!");
            yield testMBReadHoldingRegistersX03(0xAF01, 0xAF02);
            console.log("testMBReadHoldingRegistersX03() OK !!!");
            yield testMBWriteSingleRegisterX06(0x0155, 0x02AA);
            yield testMBReadInputRegistersX04(0x0155, 0x02AA);
            console.log("testMBReadInputRegistersX04() OK !!!");
            console.log("testMBWriteSingleRegisterX06() OK !!!");
            yield testMBWriteSingleCoilX05(true, false, true);
            yield testMBReadCoilsX01(true, false, true);
            yield testMBReadDiscreteInputsX02(true, false, true);
            console.log("testMBReadCoilsX01() OK !!!");
            console.log("testMBWriteSingleCoilX05() OK !!!");
            console.log("testMBReadDiscreteInputsX02() OK !!!");
            yield testMBWriteMultipleCoilsX0F(false, true, false);
            yield testMBReadCoilsX01(false, true, false);
            console.log("testMBWriteMultipleCoilsX0F() OK !!!");
            console.log("testMBReadCoilsX01() OK !!!");
            yield testMBReadWriteMultipleRegistersX17(0xA501, 0xA502);
            console.log("testMBReadWriteMultipleRegistersX17() OK !!!");
            yield testMBMaskWriteRegisterX16();
            console.log("testMBMaskWriteRegisterX16() OK !!!");
            yield testUserX11();
            console.log("testUserX11() OK !!!");
        }
        finally {
            _if.close();
        }
    });
}
test();
