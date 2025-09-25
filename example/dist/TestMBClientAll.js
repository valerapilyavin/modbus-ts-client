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
import { MBReadHoldingRegistersX03, MBReadCoilsX01, MBReadDiscreteInputsX02, MBReadInputRegistersX04, MBWriteSingleCoilX05, MBWriteSingleRegisterX06, MBWriteMultipleCoilsX0F, MBWriteMultipleRegistersX10, MBMaskWriteRegisterX16, MBReadWriteMultipleRegistersX17 } from "../../dist/MBCmd.js";
const deviceID = 1;
const registerAddress = 0;
const registerQuantity = 2;
const _if = MBClient.create({ type: "Serial", port: "COM7", baud: 57600 });
function testWriteMultipleRegistersX10() {
    return __awaiter(this, void 0, void 0, function* () {
        const value = new Array(MBWriteMultipleRegistersX10.MAX_QUONTITY);
        for (let i = 0; i < value.length; i++) {
            value[i] = 0;
        }
        const data = {
            address: registerAddress,
            value: value
        };
        yield _if.fetch(new MBWriteMultipleRegistersX10(deviceID, data));
        data.address = 0xFFFF;
        data.value = [0];
        yield _if.fetch(new MBWriteMultipleRegistersX10(deviceID, data));
    });
}
function testMBReadHoldingRegistersX03() {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: MBReadHoldingRegistersX03.MAX_QUANTITY
        };
        let res = yield _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
        if (res.value.length != MBReadHoldingRegistersX03.MAX_QUANTITY) {
            throw new Error("testMBReadHoldingRegistersX03() res.value.length");
        }
        for (let i = 0; i < res.value.length; i++) {
            if (res.value[i] != i) {
                throw new Error(`res.value[${i}] = ${res.value[i]}`);
            }
        }
        data.address = 0xFFFF;
        data.quantity = 1;
        res = yield _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
        if (res.value.length != 1) {
            throw new Error("res.value.length != 1");
        }
        if (res.value[0] != 0xFFFF) {
            throw new Error("res.value[0] != 0xFFFF");
        }
    });
}
function testMBReadInputRegistersX04() {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: MBReadInputRegistersX04.MAX_QUANTITY
        };
        let res = yield _if.fetch(new MBReadInputRegistersX04(deviceID, data));
        if (res.value.length != MBReadInputRegistersX04.MAX_QUANTITY) {
            throw new Error("testMBReadHoldingRegistersX03() res.value.length");
        }
        for (let i = 0; i < res.value.length; i++) {
            if (res.value[i] != i) {
                throw new Error(`res.value[${i}] = ${res.value[i]}`);
            }
        }
        data.address = 0xFFFF,
            data.quantity = 1;
        res = yield _if.fetch(new MBReadInputRegistersX04(deviceID, data));
        if (res.value.length != 1) {
            throw new Error("res.value.length != 1");
        }
        if (res.value[0] != 0xFFFF) {
            throw new Error("res.value[0] != 0xFFFF");
        }
    });
}
function testMBWriteSingleRegisterX06() {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: 0xFFFF,
            value: 0
        };
        for (let i = 0; i < 20; i++, data.address -= 1) {
            yield _if.fetch(new MBWriteSingleRegisterX06(deviceID, data));
        }
    });
}
function testMBWriteSingleCoilX05() {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: 0xFFFF,
            value: true
        };
        for (let i = 0; i < 20; i++, data.address -= 1) {
            yield _if.fetch(new MBWriteSingleCoilX05(deviceID, data));
        }
    });
}
function testMBReadDiscreteInputsX02() {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: MBReadDiscreteInputsX02.MAX_QUANTITY
        };
        let res = yield _if.fetch(new MBReadDiscreteInputsX02(deviceID, data));
        if (res.value.length != MBReadDiscreteInputsX02.MAX_QUANTITY) {
            throw new Error("res.value.length != MBReadDiscreteInputsX02.MAX_QUANTITY");
        }
        let rc = false;
        for (let i = 0; i < res.value.length; i++) {
            if (i & 0x1) {
                rc = true;
            }
            else {
                rc = false;
            }
            if (res.value[i] != rc) {
                throw new Error(`res.value[${i}] = ${res.value[i]}`);
            }
        }
        data.address = 0xFFFF;
        data.quantity = 1;
        res = yield _if.fetch(new MBReadDiscreteInputsX02(deviceID, data));
        if (res.value.length != 1) {
            throw new Error("res.value.length != 1");
        }
    });
}
function testMBReadCoilsX01() {
    return __awaiter(this, void 0, void 0, function* () {
        const data = {
            address: registerAddress,
            quantity: MBReadCoilsX01.MAX_QUANTITY
        };
        let res = yield _if.fetch(new MBReadCoilsX01(deviceID, data));
        if (res.value.length != MBReadCoilsX01.MAX_QUANTITY) {
            throw new Error("res.value.length != MBReadCoilsX01.MAX_QUANTITY");
        }
        let rc = false;
        for (let i = 0; i < res.value.length; i++) {
            if (i & 0x1) {
                rc = true;
            }
            else {
                rc = false;
            }
            if (res.value[i] != rc) {
                throw new Error(`res.value[${i}] = ${res.value[i]}`);
            }
        }
        data.address = 0xFFFF;
        data.quantity = 1;
        res = yield _if.fetch(new MBReadCoilsX01(deviceID, data));
        if (res.value.length != 1) {
            throw new Error("res.value.length != 1");
        }
    });
}
function testMBWriteMultipleCoilsX0F() {
    return __awaiter(this, void 0, void 0, function* () {
        const value = new Array(MBWriteMultipleCoilsX0F.MAX_QUONTITY);
        for (let i = 0; i < value.length; i++) {
            value[i] = false;
        }
        const data = {
            address: registerAddress,
            value: value
        };
        const cmd = new MBWriteMultipleCoilsX0F(deviceID, data);
        yield _if.fetch(cmd);
        data.address = 0xFFFF;
        data.value = [false];
        yield _if.fetch(new MBWriteMultipleCoilsX0F(deviceID, data));
    });
}
function testMBReadWriteMultipleRegistersX17() {
    return __awaiter(this, void 0, void 0, function* () {
        const value = new Array(MBReadWriteMultipleRegistersX17.MAX_WR_QUONTITY);
        for (let i = 0; i < value.length; i++) {
            value[i] = 0;
        }
        const data = {
            wrValue: value,
            rdQuantity: MBReadWriteMultipleRegistersX17.MAX_RD_QUONTITY,
            wrAddress: registerAddress,
            rdAddress: registerAddress
        };
        let res = yield _if.fetch(new MBReadWriteMultipleRegistersX17(deviceID, data));
        if (res.value.length != MBReadWriteMultipleRegistersX17.MAX_RD_QUONTITY) {
            throw new Error("testMBReadWriteMultipleRegistersX17() res.value.length");
        }
        for (let i = 0; i < res.value.length; i++) {
            if (res.value[i] != i) {
                throw new Error(`res.value[${i}] = ${res.value[i]}`);
            }
        }
        data.wrValue = [0];
        data.rdQuantity = 1;
        data.wrAddress = 0xFFFF;
        data.rdAddress = 0xFFFF;
        res = yield _if.fetch(new MBReadWriteMultipleRegistersX17(deviceID, data));
        if (res.value.length != 1) {
            throw new Error("testMBReadWriteMultipleRegistersX17() res.value.length != 1");
        }
    });
}
function testMBMaskWriteRegisterX16() {
    return __awaiter(this, void 0, void 0, function* () {
        yield testWriteMultipleRegistersX10();
        const data = {
            address: 0xFFFF,
            andMask: 0x0000,
            orMask: 6
        };
        yield _if.fetch(new MBMaskWriteRegisterX16(deviceID, data));
    });
}
function test() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield testWriteMultipleRegistersX10();
            console.log("testWriteMultipleRegistersX10() OK !!!");
            yield testMBReadHoldingRegistersX03();
            console.log("testMBReadHoldingRegistersX03() OK !!!");
            yield testMBReadInputRegistersX04();
            console.log("testMBReadInputRegistersX04() OK !!!");
            yield testMBWriteSingleRegisterX06();
            console.log("testMBWriteSingleRegisterX06() OK !!!");
            yield testMBWriteSingleCoilX05();
            console.log("testMBWriteSingleCoilX05() OK !!!");
            yield testMBReadDiscreteInputsX02();
            console.log("testMBReadDiscreteInputsX02() OK !!!");
            yield testMBReadCoilsX01();
            console.log("testMBReadCoilsX01() OK !!!");
            yield testMBWriteMultipleCoilsX0F();
            console.log("testMBWriteMultipleCoilsX0F() OK !!!");
            yield testMBReadWriteMultipleRegistersX17();
            console.log("testMBReadWriteMultipleRegistersX17() OK !!!");
            yield testMBMaskWriteRegisterX16();
            console.log("testMBMaskWriteRegisterX16() OK !!!");
        }
        finally {
            _if.close();
        }
    });
}
test();
