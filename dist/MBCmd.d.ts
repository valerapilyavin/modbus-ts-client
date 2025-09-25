import { MBPacket } from "./MBPacket.js";
import { MBError } from "./MBErrors.js";
import { BBPacker } from "byte-bit-packer";
export { MBPacket };
export interface MbCmdInterface {
    /**
     *  Get transmit buffer.
     *  @param {MBPacket} packet Modbus package creation class
     *  @param {boolean} MBAP Use MBAP(TCP,UDP) headers
     *  @raturn {Buffer}
     */
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    /**
     *  Set the accepted packet.
     *  @param {MBPacket} packet Modbus package creation class
     *  @param {boolean} MBAP Use MBAP(TCP,UDP) headers
     */
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    /** Modbus function code */
    readonly functionCode: number;
    /** Modbus device address */
    deviceID: number;
    /**
     *  @param {MBPacket} packet Modbus package creation class
     *  @param {boolean} MBAP Use MBAP(TCP,UDP) headers
     *  @return {boolean} true If the receive packet size is specified.
     *                         If the size of the received data is greater than or equal to the specified size or this is an error message.
     */
    rxHelper(packet: MBPacket, MBAP: boolean): boolean;
}
export type MBAddrDataType = {
    /** Element address */
    address: number;
};
export type MBBaseDataType = MBAddrDataType & {
    /** Number of elements */
    quantity: number;
};
/**
 * Base class for a modbus сommand
*/
export declare class MBCmdBase {
    /**
     *  @param {number}  deviceID - device address
     *  @param {boolean} allowZerroID - The command can work with device address 0
     *  @param {number} functionCode - Command function code
     *  @param {string} className - Command class name
     *  @trows {MBError}
    */
    protected constructor(deviceID: number, allowZerroID: boolean, functionCode: number, className: string);
    /**
     *  Check the range of a number
     *  @param {number} value - Parameter
     *  @param {string} valueName - Parameter name when describing the error
     *  @param {{ min : number , max : number  }} ramge - Parameter range
     *  @param {string} [title] - MBError title parameter
     *  @trows {MBError}
    */
    checkI(value: number, valueName: string, range: {
        min: number;
        max: number;
    }, title?: string): number;
    /**
     *  Set the device address
     *  @param {number} addr - Device address
     *  @trows {MBError}
    */
    set deviceID(addr: number);
    /**
     *  Get the device address
     *  @return {number} - Device address
    */
    get deviceID(): number;
    /**
     * Get function code
    */
    get functionCode(): number;
    /**
     * @see  {@link MbCmdInterface#rxHelper}
    */
    rxHelper(packet: MBPacket, MBAP: boolean): boolean;
    /**
     * Conver to hex string
     * @param {number}  value - Parameter
    */
    protected hexValue(value: number): string;
    /**
     * Check the size of the received packet.
     * @param {number} packetSize
     * @param {MBAP} MBAP - Use MBAP(TCP,UDP) headers
     * @return {number} - Packet data size
     * @trows {MBError}
     *
    */
    protected validateInputPacketLenRange(packetSize: number, MBAP: boolean): number;
    /**
     *  Check that the received address is equal to the specified one.
     *  @param {number} addr - Device address
     *  @trows {MBError}
    */
    protected validateDeviceAddress(addr: number): void;
    /**
     * Set the data size of the receiving packet to compare in {@link MbCmdInterface#rxHelper}
     * @param {number}  dataSize - (-1) not compare
    */
    protected setResponseDataSize(dataSize: number): void;
    /**
     * Compare the received data packet size with the specified one.
     * @param {number}  dataSize
     *  @trows {MBError}
    */
    protected validateResponseDataSize(dataSize: number): void;
    /**
     *  Check the packet CRC
     *  @param {MBPacket} packet - Packet data
     *  @param {number} dataSize - Packet data area size
     *  @param  {boolean} MBAP - Use MBAP(TCP,UDP) headers
     *  @trows {MBError}
     */
    protected validateCrc(packet: MBPacket, dataSize: number, MBAP: boolean): void;
    /**
     *  Set the packet CRC
     *  @param {MBPacket} packet - Packet data
     *  @param {number} dataSize - Packet data area size
     *  @param  {boolean} MBAP - Use MBAP(TCP,UDP) headers
     */
    protected setCrc(packet: MBPacket, dataSize: number, MBAP: boolean): void;
    /**
     * Check the device response code
     *  @param {MBPacket} packet - Packet data
     *  @param {number} dataSize - Packet data area size
     *  @trows {MBError}
     *
    */
    protected validateFunctionCode(packet: MBPacket, dataSize: number): void;
    protected errCmd(value: {
        title: string;
        detail?: string;
    }): MBError;
    private $allowZerroID;
    private $deviceAddress;
    private $responseDataSize;
    private $functionCode;
    private $className;
}
export declare class MBCmdAddressBase extends MBCmdBase {
    /**
     * @see MBCmdBase
    */
    protected constructor(deviceID: number, allowZerroID: boolean, functionCode: number, className: string);
    /**
     * Check the range of the address specified in the command.
     * @param {number} registerAddress - modbus register,coil address
     * @param {number} count - Number of registers
     * @param {number} countRange
     * @raturn { {  registerAddress : number , count  : number  } } - Clear integer
     * @trows {MBError}
    */
    protected validateRegisterAddress(registerAddress: number, count: number, countRange?: {
        min: number;
        max: number;
    }): {
        registerAddress: number;
        count: number;
    };
    /**
     * Set the range of the address specified in the command.
     * @param {number} registerAddress - modbus register,coil address
     * @param {number} count - Number of registers
     * @param {number} countRange
     * @trows {MBError}
    */
    protected setRegisterAddress(registerAddress: number, count: number, countRange?: {
        min: number;
        max: number;
    }): void;
    protected get registerAddress(): number;
    protected get quantityOfReqisters(): number;
    private $registerAddress;
    private $quantityOfReqisters;
}
declare namespace MBReadDiscreteBase {
    type Data = MBBaseDataType;
}
declare class MBReadDiscreteBase extends MBCmdAddressBase implements MbCmdInterface {
    protected static MAX_QUANTITY: number;
    protected static MIN_QUANTITY: number;
    constructor(deviceID: number, data: MBReadDiscreteBase.Data, functionCode: number, className: string);
    setup(data: MBReadDiscreteBase.Data): void;
    get value(): boolean[];
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $discrete;
    private $contextNItems;
}
export declare namespace MBReadCoilsX01 {
    type Data = MBBaseDataType;
}
export declare class MBReadCoilsX01 extends MBReadDiscreteBase {
    static readonly MAX_QUANTITY: number;
    static readonly MIN_QUANTITY: number;
    constructor(deviceID: number, data: MBReadCoilsX01.Data);
}
export declare namespace MBReadDiscreteInputsX02 {
    type Data = MBBaseDataType;
}
export declare class MBReadDiscreteInputsX02 extends MBReadDiscreteBase {
    static readonly MAX_QUANTITY: number;
    static readonly MIN_QUANTITY: number;
    constructor(deviceID: number, data: MBReadDiscreteInputsX02.Data);
}
declare namespace MBReadRegisterBase {
    type Data = MBBaseDataType;
}
declare class MBReadRegisterBase extends MBCmdAddressBase implements MbCmdInterface {
    protected static readonly MAX_QUANTITY = 125;
    protected static readonly MIN_QUANTITY = 1;
    constructor(deviceID: number, data: MBReadRegisterBase.Data, functionCode: number, className: string);
    setup(data: MBReadDiscreteBase.Data): void;
    get value(): number[];
    get bufferValue(): BBPacker;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $registers;
    private $contextNItems;
}
export declare namespace MBReadHoldingRegistersX03 {
    type Data = MBBaseDataType;
}
export declare class MBReadHoldingRegistersX03 extends MBReadRegisterBase {
    static readonly MAX_QUANTITY = 125;
    static readonly MIN_QUANTITY = 1;
    constructor(deviceID: number, data: MBReadHoldingRegistersX03.Data);
}
export declare namespace MBReadInputRegistersX04 {
    type Data = MBBaseDataType;
}
export declare class MBReadInputRegistersX04 extends MBReadRegisterBase {
    static readonly MAX_QUANTITY = 125;
    static readonly MIN_QUANTITY = 1;
    constructor(deviceID: number, data: MBReadInputRegistersX04.Data);
}
export declare namespace MBWriteSingleCoilX05 {
    type Data = MBAddrDataType & {
        value: boolean;
    };
}
export declare class MBWriteSingleCoilX05 extends MBCmdAddressBase implements MbCmdInterface {
    constructor(deviceID: number, data: MBWriteSingleCoilX05.Data);
    setup(data: MBWriteSingleCoilX05.Data): void;
    set value(value: boolean);
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $value;
    private $contextValue;
}
export declare namespace MBWriteSingleRegisterX06 {
    type Data = MBAddrDataType & {
        value: number;
    };
}
export declare class MBWriteSingleRegisterX06 extends MBCmdAddressBase implements MbCmdInterface {
    constructor(deviceID: number, data: MBWriteSingleRegisterX06.Data);
    setup(data: MBWriteSingleRegisterX06.Data): void;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $value;
}
export declare namespace MBWriteMultipleCoilsX0F {
    type Data = MBAddrDataType & {
        value: boolean[];
    };
}
export declare class MBWriteMultipleCoilsX0F extends MBCmdAddressBase implements MbCmdInterface {
    static readonly MAX_QUONTITY = 1968;
    static readonly MIN_QUONTITY = 1;
    constructor(deviceID: number, data: MBWriteMultipleCoilsX0F.Data);
    setup(data: MBWriteMultipleCoilsX0F.Data): void;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $value;
}
export declare namespace MBWriteMultipleRegistersX10 {
    type Data = MBAddrDataType & {
        value: number[] | BBPacker;
    };
}
export declare class MBWriteMultipleRegistersX10 extends MBCmdAddressBase implements MbCmdInterface {
    static readonly MAX_QUONTITY = 123;
    static readonly MIN_QUONTITY = 1;
    constructor(deviceID: number, data: MBWriteMultipleRegistersX10.Data);
    setup(data: MBWriteMultipleRegistersX10.Data): void;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $value;
}
export declare namespace MBMaskWriteRegisterX16 {
    type Data = MBAddrDataType & {
        andMask: number;
        orMask: number;
    };
}
export declare class MBMaskWriteRegisterX16 extends MBCmdAddressBase implements MbCmdInterface {
    constructor(deviceID: number, data: MBMaskWriteRegisterX16.Data);
    setup(data: MBMaskWriteRegisterX16.Data): void;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $andMask;
    private $orMask;
}
export declare namespace MBReadWriteMultipleRegistersX17 {
    type Data = {
        wrValue: number[] | BBPacker;
        rdQuantity: number;
        wrAddress: number;
        rdAddress: number;
    };
}
export declare class MBReadWriteMultipleRegistersX17 extends MBCmdAddressBase implements MbCmdInterface {
    static readonly MAX_RD_QUONTITY = 125;
    static readonly MIN_RD_QUONTITY = 1;
    static readonly MAX_WR_QUONTITY = 121;
    static readonly MIN_WR_QUONTITY = 1;
    constructor(deviceID: number, data: MBReadWriteMultipleRegistersX17.Data);
    setup(data: MBReadWriteMultipleRegistersX17.Data): void;
    get value(): number[];
    get bufferValue(): BBPacker;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private get $wrQuantity();
    private get $wrRegisterAddress();
    private $rdValue;
    private $wrValue;
    private $rdQuantity;
    protected $rdRegisterAddress: number;
    private $contextQuantity;
}
export declare namespace MBRaw {
    type Data = {
        functionCode: number;
        /** Value to write */
        value: BBPacker;
        /** Received packet function code. (Default:functionCode) */
        rdFunctionCode?: number;
        /** Check packet with error. (Default:true) */
        checkErrorAsk?: boolean;
        /** Size of the receiving packet. (Default:IterFrameTimeout)  */
        rxDataSize?: number;
    };
}
export declare class MBRaw extends MBCmdBase implements MbCmdInterface {
    constructor(deviceID: number, data: MBRaw.Data);
    setup(data: MBRaw.Data): void;
    get functionCodeRaw(): number;
    get bufferValue(): BBPacker;
    getTxBuffer(packet: MBPacket, MBAP: boolean): Buffer;
    setRxBuffer(packet: MBPacket, MBAP: boolean): void;
    private $wrData;
    private $rdData;
    private $rdFunctionCode;
    private $functionCodeRaw;
    private $checkErrorAsk;
}
