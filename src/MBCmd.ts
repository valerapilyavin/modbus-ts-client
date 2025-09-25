import {MBPacket} from "./MBPacket.js"
import {MBError } from "./MBErrors.js"
import {BBPacker} from "byte-bit-packer"

export {MBPacket}


export interface MbCmdInterface {
 
 /**
  *  Get transmit buffer.
  *  @param {MBPacket} packet Modbus package creation class
  *  @param {boolean} MBAP Use MBAP(TCP,UDP) headers
  *  @raturn {Buffer}
  */
 getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer;
 
 /**
  *  Set the accepted packet.
  *  @param {MBPacket} packet Modbus package creation class
  *  @param {boolean} MBAP Use MBAP(TCP,UDP) headers
  */
 setRxBuffer( packet : MBPacket , MBAP : boolean) : void; 
 

 /** Modbus function code */
 readonly functionCode : number;

 /** Modbus device address */ 
 deviceID : number;

 /**
  *  @param {MBPacket} packet Modbus package creation class
  *  @param {boolean} MBAP Use MBAP(TCP,UDP) headers
  *  @return {boolean} true If the receive packet size is specified.
  *                         If the size of the received data is greater than or equal to the specified size or this is an error message.
  */
 rxHelper( packet : MBPacket , MBAP : boolean ) : boolean; 

}



export type MBAddrDataType = {

   /** Element address */
   address : number,
}

export type MBBaseDataType =  MBAddrDataType & { 

     /** Number of elements */     
     quantity : number
}


const MB_MAX_INTEGER = 0xFFFF_FFFF;

/**
 * Base class for a modbus сommand 
*/
export class MBCmdBase
{
 
   /**
    *  @param {number}  deviceID - device address
    *  @param {boolean} allowZerroID - The command can work with device address 0
    *  @param {number} functionCode - Command function code
    *  @param {string} className - Command class name
    *  @trows {MBError}
   */
   protected constructor( deviceID : number , allowZerroID : boolean , functionCode : number , className : string    )
   {
      this.$className = className;  
      this.$allowZerroID = allowZerroID;
      this.deviceID = deviceID;
      this.$functionCode = MBError.valueIChecker( functionCode , { min : 0 , max : 127 } , "functionCode" , { type : 'cmd' , title : "Input parameter error" , className : this.constructor.name  } );  

   }

   /**
    *  Check the range of a number
    *  @param {number} value - Parameter
    *  @param {string} valueName - Parameter name when describing the error
    *  @param {{ min : number , max : number  }} ramge - Parameter range
    *  @param {string} [title] - MBError title parameter
    *  @trows {MBError} 
   */
   checkI( value : number , valueName : string , range : { min : number , max : number  } , title ? : string  ) : number
   {
       if( typeof title == 'string' )
       {
           return MBError.valueIChecker( value , range , valueName , { type : 'cmd' , title : title , className : this.$className , FC : this.functionCode } );
       } 


      return MBError.valueIChecker( value , range , valueName , { type : 'cmd' , title : "Input parameter error" , className : this.$className , FC : this.functionCode } );
   }

   
   /**
    *  Set the device address
    *  @param {number} addr - Device address
    *  @trows {MBError} 
   */
   public set deviceID( addr : number )
   {

      addr = MBError.valueIChecker( addr , { min : 0 , max : MBPacket.MAX_ADDRESS } , "deviceID" , { type : 'cmd' , title : "Input parameter error" , className : this.constructor.name  } );  


       if( this.$allowZerroID == false )
       {
          if( addr == 0 )
            throw new  MBError( { type : 'cmd' , title : "Zerro deviceID is not allowed" , className : this.constructor.name }  ) ;
       } 

      this.$deviceAddress = addr;

   }

   /**
    *  Get the device address
    *  @return {number} - Device address 
   */
   public get deviceID() : number
   {
     return this.$deviceAddress; 
   }

   /**
    * Get function code 
   */
   public get functionCode() : number
   {
      return this.$functionCode;
   }

   /**
    * @see  {@link MbCmdInterface#rxHelper}
   */
   public rxHelper( packet : MBPacket , MBAP : boolean ) : boolean
   {
  
      if( this.$responseDataSize < 0 )
        return false;   



       const rxSize = packet.getPushedSize(MBAP);   


       const responsePacketSize = ( MBAP ) ? ( this.$responseDataSize + MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN ) : ( this.$responseDataSize + MBPacket.MIN_PACKET_LEN )  

       if(  rxSize < responsePacketSize )
       {
          const errPacketSize = ( MBAP ) ? ( MBPacket.MBAP_ERR_PACKET_LEN  ) : ( MBPacket.ERR_PACKET_LEN );  


          if( rxSize ==  errPacketSize )
          {
              const fc :  { error  : boolean , functionCode  : number , byte : number  } = packet.functionCode;
               
              if( fc.error )
              {
                 if(  (fc.functionCode == this.$functionCode) && (  packet.address == this.$deviceAddress  )  )  
                 {
                    return true;
                 }
              } 
               

          } 

          return false; 

       }   


       return true;    

   }

   /**
    * Conver to hex string 
    * @param {number}  value - Parameter
   */
   protected  hexValue( value : number ) : string    
   {
         return `0x${value.toString(16)}`;
   }

   /**
    * Check the size of the received packet.
    * @param {number} packetSize
    * @param {MBAP} MBAP - Use MBAP(TCP,UDP) headers
    * @return {number} - Packet data size
    * @trows {MBError}
    * 
   */
   protected validateInputPacketLenRange( packetSize : number , MBAP : boolean ) : number
   {

         
      if( MBAP == false )
      {
 
         packetSize = this.checkI( packetSize , "packetSize" , { min : MBPacket.MIN_PACKET_LEN , max : MBPacket.MAX_PACKET_LEN } , "Received packet size error" );


        return packetSize - MBPacket.MIN_PACKET_LEN;
      }  


        packetSize = this.checkI( packetSize , "packetSize" , { min : MBPacket.MBAP_MIN_PACKET_LEN , max : MBPacket.MBAP_MAX_PACKET_LEN } , "Received packet size error"  );

 
        return packetSize - MBPacket.MBAP_MIN_PACKET_LEN;


   }

   /**
    *  Check that the received address is equal to the specified one. 
    *  @param {number} addr - Device address 
    *  @trows {MBError}
   */
   protected validateDeviceAddress( addr : number ) : void
   {
       if( addr != this.$deviceAddress )
       {

           throw this.errCmd(  { title :"Reply from another address" , detail : `deviceID = ${addr}` } );
       }   

   } 

   /**
    * Set the data size of the receiving packet to compare in {@link MbCmdInterface#rxHelper}
    * @param {number}  dataSize - (-1) not compare 
   */
   protected setResponseDataSize( dataSize : number )
   {
      this.$responseDataSize = dataSize;
   } 

   
   /**
    * Compare the received data packet size with the specified one.
    * @param {number}  dataSize
    *  @trows {MBError}
   */
   protected validateResponseDataSize( dataSize : number ):void
   {
       if( this.$responseDataSize < 0 )
       {
         return;
       }   


       if( this.$responseDataSize != dataSize )
       {
          throw  this.errCmd(  { title : "Received packet data size error" , detail : `expectedSize=${this.$responseDataSize},receivedSize=${dataSize}`} );         
       }

   } 

  /**
   *  Check the packet CRC
   *  @param {MBPacket} packet - Packet data
   *  @param {number} dataSize - Packet data area size
   *  @param  {boolean} MBAP - Use MBAP(TCP,UDP) headers
   *  @trows {MBError}
   */
   protected validateCrc( packet : MBPacket , dataSize : number , MBAP : boolean ):void
   {

      if( MBAP == true )
       return;   


      let crc : { result : boolean , packetCrcLo  : number , packetCrcHi : number , computeCrcLo  : number , computeCrcHi  : number };   

      crc = packet.getCrc( dataSize );


      if( crc.result == false )
      {
         throw this.errCmd( { title : "CRC error" , detail : `crcLo=${this.hexValue(crc.packetCrcLo)},crcHi=${this.hexValue(crc.packetCrcHi)},
            computedCrcLo=${this.hexValue(crc.computeCrcLo)},computedCrcHi=${this.hexValue(crc.computeCrcHi)}` });   

      } 


   }

  /**
   *  Set the packet CRC
   *  @param {MBPacket} packet - Packet data
   *  @param {number} dataSize - Packet data area size
   *  @param  {boolean} MBAP - Use MBAP(TCP,UDP) headers
   */   
   protected  setCrc( packet : MBPacket , dataSize : number , MBAP : boolean ):void
   {

      if( MBAP == true )
       return;   

      packet.setCrc( dataSize );



   }

   /**
    * Check the device response code 
    *  @param {MBPacket} packet - Packet data
    *  @param {number} dataSize - Packet data area size
    *  @trows {MBError}
    * 
   */
   protected validateFunctionCode(  packet : MBPacket , dataSize : number ):void
   {

     if( dataSize > 0 )
     {  

        const fc :  { error  : boolean , functionCode  : number , byte : number  } = packet.functionCode;

        if( fc.error )
        {
          const _errorCode =  packet.errorCode;

          if( dataSize != 1  )
          {
             throw this.errCmd( { title : "The device responded with an error code but the data size was incorrect" , detail : `errorCode=${_errorCode},dataSize=${dataSize}`} );                             
          }  

          if( fc.functionCode != this.$functionCode )
          {

              throw this.errCmd( { title : "The device responded with an error code but the function code was incorrect" , detail : `errorCode=${_errorCode},functionCode=${fc.functionCode}` });   

         } 


          throw new MBError( { type : 'error' , title : "The device responded with an error code" , EC : _errorCode , detail : `errorCode=${_errorCode}`  }  )    

        }  

        if( fc.functionCode != this.$functionCode )
        {

           throw this.errCmd( { title : "The device responded with an invalid function code" , detail : `functionCode=${fc.functionCode}` });   

        } 
     }
   }

 protected errCmd( value : { title : string , detail ? : string }   ) : MBError
 {

        return new MBError( { type : 'cmd' , title : value.title , 
                        detail: value.detail , className : this.$className , FC : this.functionCode }  );

 }


 private $allowZerroID = false;
 private $deviceAddress : number = 1;
 private $responseDataSize : number  = -1;
 private $functionCode = 0; 
 private $className : string; 
}



export class MBCmdAddressBase extends MBCmdBase {

  /**
   * @see MBCmdBase
  */
  protected constructor( deviceID : number , allowZerroID : boolean , functionCode : number , className : string  ) 
    {
       super(deviceID,allowZerroID,functionCode,className);
    }  

    
   /**
    * Check the range of the address specified in the command.
    * @param {number} registerAddress - modbus register,coil address
    * @param {number} count - Number of registers
    * @param {number} countRange
    * @raturn { {  registerAddress : number , count  : number  } } - Clear integer 
    * @trows {MBError}
   */
   protected  validateRegisterAddress( registerAddress : number , count  : number , countRange ? : { min : number , max : number  }  ) : {  registerAddress : number , count  : number  }
   {

       registerAddress = this.checkI( registerAddress , "registerAddress" , { min : 0 , max : 0xFFFF }  );




       count = this.checkI( count , "count" , { min : 0 , max : MB_MAX_INTEGER }  );


       if( typeof countRange == 'object'  )  
       {
 
          const _max = this.checkI( countRange.max , "quontiy.max" , { min : 0 , max : MB_MAX_INTEGER }  );

          const _min = this.checkI( countRange.min , "quontiy.min" , { min : 0 , max : MB_MAX_INTEGER }  );

           if( count > _max )
           {
              throw this.errCmd( { title : "Input parameter error" , detail : `quontiy > ${_max},quontiy=${count}` }   );
            
           }

           if( count <  _min )
           {
              throw this.errCmd( { title : "Input parameter error" , detail : `quontiy < ${_min},quontiy=${count}` }   );
           } 

       }
       else {
              if( count == 0 )
              {
                  throw this.errCmd( { title : "Input parameter error" , detail : "quontiy=0" }   );
              }
       } 
   
          

          if( (registerAddress + count) > (0xFFFF + 1) )
          {
              throw this.errCmd( { title : "Input parameter error" , detail : `addressRange > 0xFFFF,address=${registerAddress},quontiy=${count}`});
          }
   

       return {   registerAddress : registerAddress , count  : count   };

   }

   /**
    * Set the range of the address specified in the command.
    * @param {number} registerAddress - modbus register,coil address
    * @param {number} count - Number of registers
    * @param {number} countRange
    * @trows {MBError}
   */
   protected setRegisterAddress(  registerAddress : number , count  : number , countRange ? : { min : number , max : number  }  ) : void
   {
      ({ registerAddress :  this.$registerAddress , count : this.$quantityOfReqisters }  =  this.validateRegisterAddress( registerAddress , count , countRange ));
      
   }

   protected get registerAddress() : number {
       return this.$registerAddress;  
   }

   protected get quantityOfReqisters() : number {
       return this.$quantityOfReqisters;  
   }



  private $registerAddress = 0;
  private $quantityOfReqisters = 0;

}



namespace MBReadDiscreteBase
{
   export type Data = MBBaseDataType   

}





class MBReadDiscreteBase extends MBCmdAddressBase  implements MbCmdInterface  
{
  protected static MAX_QUANTITY = 2000;
  protected static MIN_QUANTITY = 1;


   constructor( deviceID : number , data : MBReadDiscreteBase.Data , functionCode : number , className : string )
   {

      super( deviceID , false , functionCode , className );
      this.setup( data  );
   }

   setup( data : MBReadDiscreteBase.Data  ) : void
   {
      this.setRegisterAddress( data.address , data.quantity , { min : MBReadDiscreteBase.MIN_QUANTITY , max : MBReadDiscreteBase.MAX_QUANTITY  }  );
       
   }




   get value() : boolean[]
   {
      return this.$discrete;  
   }



/*
Function code      1 Byte    0x01 
Starting Address   2 Bytes   0x0000 to 0xFFFF 
Quantity of coils  2 Bytes   1 to 2000 (0x7D0)
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer
   {
       
      

       const dataSize = 4;  

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , this.quantityOfReqisters ); 
        this.setCrc( packet , dataSize , MBAP ); 
        this.$contextNItems = MBPacket.nBits2nBytes( this.quantityOfReqisters ); 
        this.setResponseDataSize(this.$contextNItems + 1);



       return packet.getTxPacket( dataSize , MBAP );
   }

/*
Function code   1 Byte 0x01 
Byte count      1 ByteN* 
Coil Status     n Byte n = N or N+1
*/
   setRxBuffer( packet : MBPacket , MBAP : boolean ) : void 
   {

       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
          
        
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
       const resposeNItems = packet.readByte( 0 ); 

        if( resposeNItems != this.$contextNItems  )
        {
           throw this.errCmd(  { title: "The device responded with an invalid byte count field" , detail : `expectedNItems=${this.$contextNItems},receivedNItems=${resposeNItems}` } );         
        }

       this.$discrete = packet.readBits( 1 , this.quantityOfReqisters);
         

   } 

private  $discrete : boolean[] = [];
private  $contextNItems  = 0;

};




export namespace MBReadCoilsX01 {
 
  export type Data = MBBaseDataType

}


export class MBReadCoilsX01 extends MBReadDiscreteBase  
{
   static readonly MAX_QUANTITY = MBReadDiscreteBase.MAX_QUANTITY;
   static readonly MIN_QUANTITY = MBReadDiscreteBase.MIN_QUANTITY;


   constructor( deviceID : number , data : MBReadCoilsX01.Data )
   {
       super( deviceID , data , 0x01 , "MBReadCoilsX01"  );
   }


};



export namespace MBReadDiscreteInputsX02 {
 
  export type Data = MBBaseDataType

}



export class MBReadDiscreteInputsX02 extends MBReadDiscreteBase
{
   static readonly MAX_QUANTITY = MBReadDiscreteBase.MAX_QUANTITY;
   static readonly MIN_QUANTITY = MBReadDiscreteBase.MIN_QUANTITY;


   constructor(deviceID : number , data : MBReadDiscreteInputsX02.Data )
   {
       super( deviceID , data,0x02 , "MBReadDiscreteInputsX02" );
   }


};




namespace MBReadRegisterBase
{
   export type Data = MBBaseDataType
} 


class MBReadRegisterBase extends MBCmdAddressBase implements MbCmdInterface  
{
  protected static readonly MAX_QUANTITY = 125;
  protected static readonly MIN_QUANTITY = 1;


   constructor( deviceID : number , data : MBReadRegisterBase.Data , functionCode : number , className : string )
   {
      super( deviceID , false , functionCode , className );
      this.setup( data );
   }


   setup( data : MBReadDiscreteBase.Data  ) : void
   {
      this.setRegisterAddress( data.address , data.quantity , { min : MBReadRegisterBase.MIN_QUANTITY , max :  MBReadRegisterBase.MAX_QUANTITY } );      
   }



   get value() : number[]
   {
      return this.$registers.readArrU16( 0 );  
   }

   get bufferValue() : BBPacker
   {
      return this.$registers;
   }




/*
Function code            1 Byte    0x03 
Starting Address         2 Bytes   0x0000 to 0xFFFF 
Quantity of Registers    2 Bytes   1 to 125 (0x7D)
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer
   {
 

       const dataSize = 4;  
       const num = this.quantityOfReqisters;

       

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , num ); 
        this.setCrc( packet , dataSize , MBAP ); 
        this.$contextNItems = num*2; 


        this.setResponseDataSize(this.$contextNItems + 1);



       return packet.getTxPacket( dataSize , MBAP );
   }

/*
Function code    1 Byte  0x03 
Byte count       1 Byte 2 x N* 
Register value   N* x 2 Bytes
*/
   setRxBuffer( packet : MBPacket , MBAP : boolean ) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
 
          
          
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
 
       const resposeNItems = packet.readByte( 0 ); 

        if( resposeNItems != this.$contextNItems  )
        {
           throw  this.errCmd (  { title : "The device responded with an invalid byte count field" , detail: `expectedNItems=${this.$contextNItems},receivedNItems=${resposeNItems}` });         
        }


       this.$registers.arrayBuffer =  packet.read16Buffer( 1 , this.quantityOfReqisters );
         

   } 

private  $registers : BBPacker =  MBPacket.buildBuffer( 0  );
private  $contextNItems : number = 0
};




export namespace MBReadHoldingRegistersX03 {
 
  export type Data = MBBaseDataType

}


export class MBReadHoldingRegistersX03 extends MBReadRegisterBase 
{
  static readonly MAX_QUANTITY = MBReadRegisterBase.MAX_QUANTITY;
  static readonly MIN_QUANTITY = MBReadRegisterBase.MIN_QUANTITY;
   
   constructor( deviceID : number , data : MBReadHoldingRegistersX03.Data )
   {
       super( deviceID , data,0x03 , "MBReadHoldingRegistersX03" );
   }



};



export namespace MBReadInputRegistersX04 {
 
  export type Data = MBBaseDataType

}


export class MBReadInputRegistersX04 extends MBReadRegisterBase
{
  static readonly MAX_QUANTITY = MBReadRegisterBase.MAX_QUANTITY;
  static readonly MIN_QUANTITY = MBReadRegisterBase.MIN_QUANTITY;

   constructor(deviceID : number , data : MBReadInputRegistersX04.Data )
   {
       super( deviceID , data,0x04 , "MBReadInputRegistersX04" );
   }

};




export namespace MBWriteSingleCoilX05 {

  export type Data = MBAddrDataType & { value : boolean }

}




export class MBWriteSingleCoilX05 extends MBCmdAddressBase implements MbCmdInterface
{

   constructor( deviceID : number , data : MBWriteSingleCoilX05.Data  )
   {
      super( deviceID , true , 0x05 , "MBWriteSingleCoilX05" );
      this.setup(data);
      
   }

   setup( data : MBWriteSingleCoilX05.Data  ) : void
   {
      this.setRegisterAddress( data.address , 1  );
      this.$value = data.value;
   }




   set value( value : boolean ) 
   {  
      this.$value = value;  
   }


/*
Function code    1 Byte  0x05
Output Address   2 Bytes 0x0000 to 0xFFFF
Output Value     2 Bytes 0x0000 or 0xFF00
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer
   {
       const dataSize = 4;  
       const value = this.$value ? 0xFF00 : 0x0000;
       

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , value ); 
        this.setCrc( packet,  dataSize , MBAP ); 
        this.$contextValue = value;

        this.setResponseDataSize( 4  );



       return packet.getTxPacket( dataSize , MBAP);
   }

/*
Function code   1 Byte  0x05
Output Address  2 Bytes 0x0000 to 0xFFFF
Output Value    2 Bytes 0x0000 or 0xFF00
*/
   setRxBuffer( packet : MBPacket , MBAP : boolean) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
          
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
       const resposeCoilAddress = packet.readWord( 0 );
       const responseValue = packet.readWord( 2 );
       
       if( resposeCoilAddress != this.registerAddress )
       {
           throw this.errCmd( { title : "The device responded with an invalid coil address field" , 
            detail : `expectedCoilAddress=${this.hexValue(this.registerAddress)},
            receivedCoilAddress=${this.hexValue(resposeCoilAddress)}` });         

       }

       if( responseValue != this.$contextValue )
       {
           throw this.errCmd( { title : "The device responded with an invalid value field" , 
           detail: `expectedValue=${this.hexValue(this.$contextValue)},
             receivedValue=${this.hexValue(responseValue)}`});         

       }



   } 

private  $value = false;
private  $contextValue : number = 0; 


};




export namespace MBWriteSingleRegisterX06 {

  export type Data = MBAddrDataType & { value : number }

}




export class MBWriteSingleRegisterX06 extends MBCmdAddressBase implements MbCmdInterface
{


   constructor( deviceID : number ,  data : MBWriteSingleRegisterX06.Data  )
   {
      super( deviceID , true , 0x06 , "MBWriteSingleRegisterX06" );
      this.setup( data );
      
   }

   setup( data : MBWriteSingleRegisterX06.Data ) : void
   {
      this.setRegisterAddress( data.address , 1  );
      this.$value = data.value; 
   }


/*
Function code      1 Byte 0x06
Register Address   2 Bytes 0x0000 to 0xFFFF
Register Value     2 Bytes 0x0000 to 0xFFFF
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer
   {
       const dataSize = 4;  
       

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , this.$value ); 
        this.setCrc( packet , dataSize , MBAP ); 

        this.setResponseDataSize(4 );



       return packet.getTxPacket( dataSize , MBAP);
   }

/*
Function code      1 Byte  0x06
Register Address   2 Bytes 0x0000 to 0xFFFF
Register Value     2 Bytes 0x0000 to 0xFFFF
*/
   setRxBuffer( packet : MBPacket , MBAP : boolean ) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
           
   
       this.validateCrc( packet , dataSize , MBAP);
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
       const resposeRegisterAddress = packet.readWord( 0 );
       const responseValue = packet.readWord( 2 );
       
       if( resposeRegisterAddress != this.registerAddress )
       {
           throw this.errCmd( { title : "The device responded with an invalid register address field" , 
           detail: `expectedRegisterAddress=${this.hexValue(this.registerAddress)},
            receivedRegisterAddress=${this.hexValue(resposeRegisterAddress)}`});         

       }

       if( responseValue != this.$value )
       {
           throw this.errCmd( { title : "The device responded with an invalid value field" , 
           detail: `expectedValue=${this.hexValue(this.$value)},
             receivedValue=${this.hexValue(responseValue)}`});         

       }



   } 

private  $value : number = 0;


};



export namespace MBWriteMultipleCoilsX0F {

  export type Data = MBAddrDataType & { value :  boolean[] }

}



export class MBWriteMultipleCoilsX0F extends MBCmdAddressBase implements MbCmdInterface
{

  static readonly MAX_QUONTITY = 1968;
  static readonly MIN_QUONTITY = 1;
 

   constructor( deviceID : number , data : MBWriteMultipleCoilsX0F.Data   )
   {
      super( deviceID , true , 0x0F , "MBWriteMultipleCoilsX0F" );
      this.setup( data );
   }

   setup( data : MBWriteMultipleCoilsX0F.Data )
   {
       this.setRegisterAddress( data.address , data.value.length , { min : MBWriteMultipleCoilsX0F.MIN_QUONTITY , max : MBWriteMultipleCoilsX0F.MAX_QUONTITY } );
       this.$value = data.value;
   }





/*
Function code          1 Byte 0x0F 
Starting Address       2 Bytes 0x0000 to 0xFFFF 
Quantity of Outputs    2 Bytes0x0001 to 0x07B0 
Byte Count             1 ByteN* 
Outputs Value          N* x 1 Byte
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer
   {
       
       const nBytes = BBPacker.nBits2nBytes( this.quantityOfReqisters );
       const dataSize = nBytes + 5;  
       
       
      

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , this.quantityOfReqisters );
        packet.writeByte(  4 , nBytes ); 
        packet.writeBits(  5 , this.$value  );  

        this.setCrc( packet , dataSize ,  MBAP); 
 
         

        this.setResponseDataSize( 4 );



       return packet.getTxPacket( dataSize , MBAP );
   }

/*
Function code         1 Byte  0x0F 
Starting Address      2 Bytes 0x0000 to 0xFFFF 
Quantity of Outputs   2 Bytes 0x0001 to 0x07B0
*/

   setRxBuffer( packet : MBPacket , MBAP : boolean ) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
          
      
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
       const resposeAddress = packet.readWord( 0 );
       const responseQuantity = packet.readWord( 2 );
       
       if( resposeAddress != this.registerAddress )
       {
           throw this.errCmd( { title : "The device responded with an invalid register address field" , 
            detail:`expectedRegisterAddress=${this.hexValue(this.registerAddress)},
            receivedRegisterAddress=${this.hexValue(resposeAddress)}`});         

       }

       if( responseQuantity != this.quantityOfReqisters )
       {
           throw this.errCmd( { title : "The device responded with an invalid quantity field" , 
            detail:`expectedQuantity=${this.hexValue(this.quantityOfReqisters)},
             receivedQuantity=${this.hexValue(responseQuantity)}`});         

       }



   } 

private  $value : boolean[] = [];




};




export namespace MBWriteMultipleRegistersX10 {

  export type Data = MBAddrDataType & { value :  number[] | BBPacker }

}




export class MBWriteMultipleRegistersX10 extends MBCmdAddressBase implements MbCmdInterface
{

  static readonly MAX_QUONTITY = 123;
  static readonly MIN_QUONTITY = 1;

   constructor( deviceID : number , data : MBWriteMultipleRegistersX10.Data  )
   {
      super( deviceID , true , 0x10 , "MBWriteMultipleRegistersX10");
      this.setup(data);
   }

   setup( data : MBWriteMultipleRegistersX10.Data )
   {
      let _quantity = 0;  

       if( data.value instanceof BBPacker )
       {
          _quantity = data.value.getNumber16();
       } 
       else {
              _quantity = data.value.length;
       }

        this.setRegisterAddress( data.address , _quantity , { min : MBWriteMultipleRegistersX10.MIN_QUONTITY , max : MBWriteMultipleRegistersX10.MAX_QUONTITY } );

       if( data.value instanceof BBPacker )
       {
           this.$value = data.value;
       } 
       else {

              this.$value.createArrayBuffer( data.value.length *BBPacker.SIZE16 ); 
              this.$value.writeArrU16( 0 , data.value ); 
       }
       


   } 






/*
Function code           1 Byte 0x10
Starting Address        2 Bytes 0x0000 to 0xFFFF
Quantity of Registers   2 Bytes 0x0001 to 0x007B
Byte Count              1 Byte 2 x N*
Registers Value         N* x 2 Bytes value
*/

   getTxBuffer( packet : MBPacket, MBAP : boolean ) : Buffer
   {
       
       const nBytes = this.quantityOfReqisters*2;  
       const dataSize = nBytes + 5;  
       
   

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , this.quantityOfReqisters );
        packet.writeByte(  4 , nBytes ); 
        packet.writeBuffer(  5 , this.$value.arrayBuffer );

        this.setCrc( packet , dataSize , MBAP); 
 
    
        this.setResponseDataSize(4 );



       return packet.getTxPacket( dataSize , MBAP);
   }

/*
Function code            1 Byte   0x10
Starting Address         2 Bytes  0x0000 to 0xFFFF
Quantity of Registers    2 Bytes  1 to 123 (0x7B)
*/
   setRxBuffer( packet : MBPacket, MBAP : boolean  ) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
          
     
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
       const resposeAddress = packet.readWord( 0 );
       const responseQuantity = packet.readWord( 2 );
       
       if( resposeAddress != this.registerAddress )
       {
           throw this.errCmd( { title : "The device responded with an invalid register address field" , 
            detail:`expectedRegisterAddress=${this.hexValue(this.registerAddress)},
            receivedRegisterAddress=${this.hexValue(resposeAddress)}`});         

       }

       if( responseQuantity != this.quantityOfReqisters )
       {
           throw this.errCmd( { title : "The device responded with an invalid quantity field" , 
            detail:`expectedQuantity=${this.hexValue(this.quantityOfReqisters)},
             receivedQuantity=${this.hexValue(responseQuantity)}`});         

       }



   } 

private  $value : BBPacker = MBPacket.buildBuffer( 0 );




};



export namespace MBMaskWriteRegisterX16 {

  export type Data = MBAddrDataType & {  andMask : number , orMask : number }

}




export class MBMaskWriteRegisterX16 extends MBCmdAddressBase implements MbCmdInterface
{
 

   constructor( deviceID : number , data : MBMaskWriteRegisterX16.Data  )
   {
      super( deviceID , true , 0x16 , "MBMaskWriteRegisterX16");
      this.setup(data);
   }

   setup( data : MBMaskWriteRegisterX16.Data ) : void
   {
     this.setRegisterAddress( data.address , 1 );
     this.$andMask = this.checkI( data.andMask , "andMask" , { min : 0 , max : 0xFFFF }  );
     this.$orMask = this.checkI( data.orMask , "orMask" , { min : 0 , max : 0xFFFF }  );

   }






/*
Function code       1 Byte 0x16
Reference Address   2 Bytes 0x0000 to 0xFFFF
And_Mask            2 Bytes 0x0000 to 0xFFFF
Or_Mask             2 Bytes 0x0000 to 0xFFFF
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean) : Buffer
   {
       const dataSize = 6;  
       

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.registerAddress );
        packet.writeWord(  2 , this.$andMask );
        packet.writeWord(  4 , this.$orMask );

        this.setCrc( packet , dataSize , MBAP); 

        this.setResponseDataSize(6 );



       return packet.getTxPacket( dataSize , MBAP );
   }

/*
Function code        1 Byte 0x16
Reference Address    2 Bytes 0x0000 to 0xFFFF
And_Mask             2 Bytes 0x0000 to 0xFFFF
Or_Mask              2 Bytes 0x0000 to 0xFFFF
*/

   setRxBuffer( packet : MBPacket , MBAP : boolean) : void 
   {
        const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );

          
       
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );
       const resposeRegisterAddress = packet.readWord( 0 );
       const responseAndMask = packet.readWord( 2 );
       const responseOrMask = packet.readWord( 4 );



       if( resposeRegisterAddress != this.registerAddress )
       {
           throw this.errCmd( { title : "The device responded with an invalid register address field" , 
           detail: `expectedRegisterAddress=${this.hexValue(this.registerAddress)},
             receivedRegisterAddress=${this.hexValue(resposeRegisterAddress)}`});         

       }

       if( responseAndMask != this.$andMask )
       {
           throw this.errCmd( { title : "The device responded with an invalid and mask field" , 
            detail:`expectedAndMask=${this.hexValue(this.$andMask)},
             receivedAndMask=${this.hexValue(responseAndMask)}`});         

       }

       if( responseOrMask != this.$orMask )
       {
           throw this.errCmd( {title:"The device responded with an invalid or mask field" , 
            detail:`expectedOrMask=${this.hexValue(this.$orMask)},
             receivedOrMask=${this.hexValue(responseOrMask)}`});         

       }



   } 

private  $andMask : number = 0;
private  $orMask : number = 0;




};





export namespace MBReadWriteMultipleRegistersX17 
{
   export type Data = {
        wrValue : number[] | BBPacker ,
        rdQuantity: number,  
        wrAddress : number,
        rdAddress : number
    }
};


export class MBReadWriteMultipleRegistersX17 extends MBCmdAddressBase implements MbCmdInterface 
{


  static readonly MAX_RD_QUONTITY = 125;
  static readonly MIN_RD_QUONTITY = 1;

  static readonly MAX_WR_QUONTITY = 121;
  static readonly MIN_WR_QUONTITY = 1;

   constructor( deviceID : number , data : MBReadWriteMultipleRegistersX17.Data  )
   {
      super( deviceID , false , 0x17 , "MBReadWriteMultipleRegistersX17" );
      this.setup( data );   
  }

   setup( data : MBReadWriteMultipleRegistersX17.Data )
   {
      let _wrQuantity = 0;

       if( data.wrValue instanceof BBPacker )
       {
          _wrQuantity = data.wrValue.getNumber16();
       } 
       else {
              _wrQuantity = data.wrValue.length;
       }

      this.setRegisterAddress( data.wrAddress , _wrQuantity , { min : MBReadWriteMultipleRegistersX17.MIN_WR_QUONTITY , max : MBReadWriteMultipleRegistersX17.MAX_WR_QUONTITY } );
 


      ({ registerAddress :  this.$rdRegisterAddress , count : this.$rdQuantity } =   this.validateRegisterAddress( 
           data.rdAddress , 
           data.rdQuantity , 
          { min : MBReadWriteMultipleRegistersX17.MIN_RD_QUONTITY , max : MBReadWriteMultipleRegistersX17.MAX_RD_QUONTITY} )
      );


      if( data.wrValue instanceof BBPacker )
       {
          this.$wrValue = data.wrValue;
       }  
       else {
                     this.$wrValue.createArrayBuffer( data.wrValue.length *BBPacker.SIZE16 ); 
                     this.$wrValue.writeArrU16( 0 , data.wrValue ); 
       }  


   }
    
  


   get value() : number[]
   {
      return this.$rdValue.readArrU16( 0 );  
   }

   get bufferValue() : BBPacker
   {
      return this.$rdValue;
   } 




/*
Function code            1 Byte 0x17 
Read Starting Address    2 Bytes 0x0000 to 0xFFFF 
Quantity to Read         2 Bytes 0x0001 to 0x007D 
Write Starting Address   2 Bytes 0x0000 to 0xFFFF 
Quantity to Write        2 Bytes 0x0001 to 0X0079 
Write Byte Count1        Byte 2 x N* 
Write Registers          ValueN*x 2 Bytes
*/

   getTxBuffer( packet : MBPacket , MBAP : boolean) : Buffer
   {
       
        const wrRegisterBytes = this.$wrQuantity*2;
        const dataSize = wrRegisterBytes + 9;    



        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;
        packet.writeWord(  0 , this.$rdRegisterAddress );  
        packet.writeWord(  2 , this.$rdQuantity ); 

        packet.writeWord(  4 , this.$wrRegisterAddress );  
        packet.writeWord(  6 , this.$wrQuantity ); 


        packet.writeByte(  8 , wrRegisterBytes ); 

        packet.writeBuffer(  9 , this.$wrValue.arrayBuffer );

        this.setCrc( packet , dataSize , MBAP);
        

        this.$contextQuantity = this.$rdQuantity*2;

    
        this.setResponseDataSize( this.$contextQuantity + 1 );



       return packet.getTxPacket( dataSize , MBAP );
   }

/*
Function code          1 Byte 0x17 
Byte Count             1 Byte 2 x N'* 
Read Registers value   N'* x 2 Bytes
*/

   setRxBuffer( packet : MBPacket  , MBAP : boolean) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP);
          
      
       this.validateCrc( packet , dataSize , MBAP );
       this.validateDeviceAddress( packet.address );  
       this.validateFunctionCode(  packet , dataSize ); 
       this.validateResponseDataSize( dataSize );

       const responseQuantity = packet.readByte( 0 );
       
       if( responseQuantity != this.$contextQuantity )
       {
           throw this.errCmd( {title:"The device responded with an invalid quantity field" , 
            detail:`expectedQuantity=${this.hexValue(this.$contextQuantity)},
             receivedQuantity=${this.hexValue(responseQuantity)}`});         

       }

       this.$rdValue.arrayBuffer =  packet.read16Buffer( 1 , this.$rdQuantity );

   





   } 

  private get $wrQuantity() : number
  {
    
    return this.quantityOfReqisters;
  }

  private get $wrRegisterAddress() : number
  {
     return this.registerAddress; 
  }

private  $rdValue : BBPacker =  MBPacket.buildBuffer( 0 ); 
private  $wrValue : BBPacker =  MBPacket.buildBuffer( 0 );


private   $rdQuantity = 0;

protected $rdRegisterAddress = 0;


private  $contextQuantity : number = 0; 


};


export namespace MBRaw 
{
   export type Data = {

        functionCode : number,
      
        /** Value to write */
        value : BBPacker,

        /** Received packet function code. (Default:functionCode) */
        rdFunctionCode ? : number, 

        /** Check packet with error. (Default:true) */
        checkErrorAsk ? : boolean,

        /** Size of the receiving packet. (Default:IterFrameTimeout)  */
        rxDataSize  ? : number,  
    }
};




export class MBRaw extends MBCmdBase implements MbCmdInterface  
{


   constructor( deviceID : number , data : MBRaw.Data )
   {
      super( deviceID , true , data.functionCode , "MBRaw" );
      this.setup( data );
   }

   setup( data : MBRaw.Data ) : void
   {
      this.$wrData = data.value;

      if( typeof data.rdFunctionCode == 'number' )
      {
         this.$rdFunctionCode = data.rdFunctionCode;
      }  
      else {
             this.$rdFunctionCode = this.functionCode;
      }

      if( typeof data.checkErrorAsk == 'boolean' )
      {
         this.$checkErrorAsk = data.checkErrorAsk;
      } 
      else {
              this.$checkErrorAsk = true;
      }

      if( typeof data.rxDataSize == 'number'  )
      {
         this.setResponseDataSize( data.rxDataSize );
      } 
      else {
              this.setResponseDataSize( -1 );
      }


   }

   
   get functionCodeRaw() : number
   {
      return this.$functionCodeRaw;
   }

   get bufferValue() : BBPacker
   {
       return this.$rdData; 
   }



   getTxBuffer( packet : MBPacket , MBAP : boolean ) : Buffer
   {
 
        const dataSize = this.$wrData.arrayBufferSize;  

        packet.address = this.deviceID;
        packet.functionCode = this.functionCode;

        packet.writeBuffer( 0 , this.$wrData.arrayBuffer );


        this.setCrc( packet, dataSize , MBAP ); 
      


       return packet.getTxPacket( dataSize , MBAP );
   }

   setRxBuffer( packet : MBPacket , MBAP : boolean ) : void 
   {
       const dataSize = this.validateInputPacketLenRange( packet.getPushedSize(MBAP) , MBAP );
 
       this.validateCrc( packet , dataSize , MBAP );

       this.validateDeviceAddress( packet.address );
          
      let fc :  { error  : boolean , functionCode  : number , byte : number };

      fc = packet.functionCode; 
      this.$functionCodeRaw = fc.byte;


      if( this.$checkErrorAsk  )  
      {
        if( fc.error )
        {
          const _errorCode =  packet.errorCode;
          
          if(  this.$rdFunctionCode >= 0 )
          {

              if( fc.functionCode != this.$rdFunctionCode )
              {
                 throw this.errCmd( { title : "The device responded with an error code but the function code was incorrect" , detail : `errorCode=${_errorCode},functionCode=${fc.functionCode}` });   
              } 


         }  
          
          throw new MBError( { type : 'error' , title : "The device responded with an error code" , EC : _errorCode , detail : `errorCode=${_errorCode}`  }  ) 
         
        }  
          
      } 

      if(  this.$rdFunctionCode >= 0 )
      {

        if( fc.functionCode != this.$rdFunctionCode )
        {

           throw this.errCmd( { title : "The device responded with an invalid function code" , detail : `functionCode=${fc.functionCode}` });   

        } 


      }  

      this.validateResponseDataSize( dataSize ); 

       this.$rdData.arrayBuffer =  packet.read8Buffer( 0 , dataSize );
         

   } 

private  $wrData : BBPacker =  MBPacket.buildBuffer( 0  );
private  $rdData : BBPacker =  MBPacket.buildBuffer( 0  );
private  $rdFunctionCode : number = 0;
private  $functionCodeRaw : number = 0;

private  $checkErrorAsk  : boolean = true;


};




