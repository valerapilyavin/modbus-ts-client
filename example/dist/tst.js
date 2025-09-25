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
import { MBReadHoldingRegistersX03, MBRaw } from "../../dist/MBCmd.js";
import { BBPacker } from "byte-bit-packer";
const deviceID = 1;
const registerAddress = 1;
const registerQuantity = 2;
const rdTimeout = 10000;
const sync = true;
let _if;
function testRtuOverUdp() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "RtuOverUdp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout });
            const data = {
                address: registerAddress,
                quantity: registerQuantity
            };
            const req = _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
            const res = yield req;
            let arr = res.value;
            console.log("itemsNumber = ", arr.length);
            for (let i = 0; i < arr.length; i++) {
                const valueStr = `value[${i}] = 0x${arr[i].toString(16).padStart(4, '0')}`;
                console.log(valueStr);
            }
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testRtuOverUdpRaw() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "RtuOverUdp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout });
            const wrPacker = new BBPacker(4, { littleEndian: false });
            wrPacker.writeU16(0, registerAddress);
            wrPacker.writeU16(2, registerQuantity);
            const data = {
                functionCode: 0x03,
                value: wrPacker
            };
            const req = _if.fetch(new MBRaw(deviceID, data));
            const res = yield req;
            const rdPacker = res.bufferValue;
            console.log("itemsNumber = ", rdPacker.getNumber16(1));
            function print(index, data) {
                const valueStr = `value[${index}] = 0x${data.toString(16).padStart(4, '0')}`;
                console.log(valueStr);
                return true;
            }
            rdPacker.forAllUint16(print, 1);
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testRtuOverTcp() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "RtuOverTcp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout });
            const data = {
                address: registerAddress,
                quantity: registerQuantity
            };
            const req = _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
            const res = yield req;
            let arr = res.value;
            console.log("itemsNumber = ", arr.length);
            for (let i = 0; i < arr.length; i++) {
                const valueStr = `value[${i}] = 0x${arr[i].toString(16).padStart(4, '0')}`;
                console.log(valueStr);
            }
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testRtuOverTcpRaw() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "RtuOverTcp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout });
            const wrPacker = new BBPacker(4, { littleEndian: false });
            wrPacker.writeU16(0, registerAddress);
            wrPacker.writeU16(2, registerQuantity);
            const data = {
                functionCode: 0x03,
                value: wrPacker
            };
            const req = _if.fetch(new MBRaw(deviceID, data));
            const res = yield req;
            const rdPacker = res.bufferValue;
            console.log("itemsNumber = ", rdPacker.getNumber16(1));
            function print(index, data) {
                const valueStr = `value[${index}] = 0x${data.toString(16).padStart(4, '0')}`;
                console.log(valueStr);
                return true;
            }
            rdPacker.forAllUint16(print, 1);
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testUdp() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "Udp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout, syncMode: sync });
            const data = {
                address: registerAddress,
                quantity: registerQuantity
            };
            const req = _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
            const res = yield req;
            let arr = res.value;
            console.log("itemsNumber = ", arr.length);
            for (let i = 0; i < arr.length; i++) {
                const valueStr = `value[${i}] = 0x${arr[i].toString(16).padStart(4, '0')}`;
                console.log(valueStr);
            }
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testUdpRaw() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "Udp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout, syncMode: sync });
            const wrPacker = new BBPacker(4, { littleEndian: false });
            wrPacker.writeU16(0, registerAddress);
            wrPacker.writeU16(2, registerQuantity);
            const data = {
                functionCode: 0x03,
                value: wrPacker
            };
            const req = _if.fetch(new MBRaw(deviceID, data));
            const res = yield req;
            const rdPacker = res.bufferValue;
            console.log("itemsNumber = ", rdPacker.getNumber16(1));
            function print(index, data) {
                const valueStr = `value[${index}] = 0x${data.toString(16).padStart(4, '0')}`;
                console.log(valueStr);
                return true;
            }
            rdPacker.forAllUint16(print, 1);
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testTcp() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "Tcp", remoteIp: "5.182.4.56", remotePort: 502, rdTimeout: rdTimeout, syncMode: sync });
            const data = {
                address: registerAddress,
                quantity: registerQuantity
            };
            const req = _if.fetch(new MBReadHoldingRegistersX03(deviceID, data));
            const res = yield req;
            let arr = res.value;
            console.log("itemsNumber = ", arr.length);
            for (let i = 0; i < arr.length; i++) {
                const valueStr = `value[${i}] = 0x${arr[i].toString(16).padStart(4, '0')}`;
                console.log(valueStr);
            }
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
function testTcpRaw() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            _if = MBClient.create({ type: "Tcp", remoteIp: "127.0.0.1", remotePort: 502, rdTimeout: rdTimeout, syncMode: sync });
            const wrPacker = new BBPacker(4, { littleEndian: false });
            wrPacker.writeU16(0, registerAddress);
            wrPacker.writeU16(2, registerQuantity);
            const data = {
                functionCode: 0x03,
                value: wrPacker
            };
            const req = _if.fetch(new MBRaw(deviceID, data));
            const res = yield req;
            const rdPacker = res.bufferValue;
            console.log("itemsNumber = ", rdPacker.getNumber16(1));
            function print(index, data) {
                const valueStr = `value[${index}] = 0x${data.toString(16).padStart(4, '0')}`;
                console.log(valueStr);
                return true;
            }
            rdPacker.forAllUint16(print, 1);
        }
        finally {
            _if === null || _if === void 0 ? void 0 : _if.close();
        }
    });
}
testTcp();
