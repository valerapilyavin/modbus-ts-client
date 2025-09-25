import {BBPacker} from "byte-bit-packer"




export class MBPacket {

   static readonly HEADER_LEN : number = 2;
   static readonly CRC_LEN : number = 2;
   static readonly MAX_PACKET_LEN : number = 255; 
   static readonly MIN_PACKET_LEN : number = MBPacket.HEADER_LEN + MBPacket.CRC_LEN; 
   static readonly MAX_PACKET_DATA_LEN : number = MBPacket.MAX_PACKET_LEN - MBPacket.MIN_PACKET_LEN;
   
   static readonly ERR_PACKET_LEN =  MBPacket.HEADER_LEN + MBPacket.CRC_LEN + 1;

   static readonly MAX_ADDRESS : number = 0xFF;


   static readonly MBAP_HEADER_LEN : number = (3*2)
   
   static readonly MBAP_MAX_PACKET_LEN : number = (MBPacket.MAX_PACKET_LEN - MBPacket.CRC_LEN) + MBPacket.MBAP_HEADER_LEN;  
   static readonly MBAP_MIN_PACKET_LEN : number =  MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN;
   static readonly MBAP_MIN_PACKET_DATA_LEN = MBPacket.HEADER_LEN; 
   static readonly MBAP_MAX_PACKET_DATA_LEN = MBPacket.MAX_PACKET_DATA_LEN;

   static readonly MBAP_ERR_PACKET_LEN =  MBPacket.MBAP_HEADER_LEN + MBPacket.HEADER_LEN + 1;

   static readonly DATA_OFFSET = MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN;

   constructor()
   {
   	  this.$packer =  MBPacket.buildBuffer( MBPacket.MAX_PACKET_LEN +  MBPacket.MBAP_HEADER_LEN);
   }


   get packer() : BBPacker
   {
     return this.$packer;
   }


   static nBits2nBytes( nBits : number )
   {
      return BBPacker.nBits2nBytes( nBits );
   }

   static buildBuffer( size : number  )
   {
      return new BBPacker(size , {littleEndian:false});
   }

   set address( addr : number  )
   {
       this.$packer.writeU8( MBPacket.MBAP_HEADER_LEN , addr  );
    
   }

   get address(   ) : number
   {
     return this.$packer.readU8(MBPacket.MBAP_HEADER_LEN);
   }


   set functionCode( code : number  )
   {
       this.$packer.writeU8( MBPacket.MBAP_HEADER_LEN + 1 , code  ); 
   }

   get functionCode(   ) : { error  : boolean , functionCode  : number , byte : number }
   {
      const byte = this.$packer.readU8( MBPacket.MBAP_HEADER_LEN + 1  );

      const error = (byte & 0x80) ? true : false;

      const functionCode = byte & 0x7F;


      const rc : { error  : boolean ,  functionCode  : number , byte : number } = {
        error  : error ,  
        functionCode  : functionCode,
        byte : byte,
      } 
     
     return rc;
   }

   get errorCode(  ) : number
   {
      return this.readByte( 0 );
   }


/*
0001: Transaction Identifier
0000: Protocol Identifier
0006: Message Length (6 bytes to follow)

*/

  set MBAPTransactionId( word : number  )
  {

     this.$packer.writeU16( 0 , word  ); 

  }

  set MBAPProtocolId( word : number  )
  {
     this.$packer.writeU16( 2 , word  ); 
  }

  set MBAPMessageLength( word : number  )
  {
     this.$packer.writeU16( 4 , word  ); 
  }

  get MBAPTransactionId(  ) : number
  {
     return this.$packer.readU16(0);
  }

  get MBAPProtocolId(   ) : number
  {
     return this.$packer.readU16(2); 
  }

  get MBAPMessageLength(  ) : number
  {
     return this.$packer.readU16(4); 
  }





   getTxPacket( dataSize : number , MBAP : boolean ): Buffer
   {
      let arr : ArrayBuffer;   
          
      if( MBAP == false ) 
      {
        arr = this.$packer.getCopyOfArrayBuffer( MBPacket.MBAP_HEADER_LEN , dataSize + MBPacket.MIN_PACKET_LEN );
      }
      else {
             const size = dataSize + MBPacket.HEADER_LEN;  
             this.MBAPMessageLength = size;    
             arr = this.$packer.getCopyOfArrayBuffer( 0 , size + MBPacket.MBAP_HEADER_LEN ); 
      }
         
      return Buffer.from(arr);  
   }

 
   resetPush(MBAP : boolean) : void {
      
       if( MBAP == false )
       {

           this.$packer.index = MBPacket.MBAP_HEADER_LEN;
         
       }
       else {
              this.$packer.index = 0;    
           
       }

   } 


   pushBuffer(  buffer : Buffer , size ? : number , index ? : number ) : void
   {
      let _size : number =  buffer.length;
      let _index : number = buffer.byteOffset;             

      if( typeof size == 'number'  )
      {
        _size = this.checkUI(size);
      }

      if( typeof index == 'number' ) 
      {
         index = this.checkUI(index);
         _index += index;
      } 

      this.$packer.pushArrayBuffer( buffer.buffer as ArrayBuffer,  _size , _index );
    
   }
   
   getPushedSize( MBAP : boolean ) : number
   {
      const size = this.$packer.indexFullSize;   
  
     
       

      if( MBAP == true )
        return size;  


      if( size < MBPacket.MBAP_HEADER_LEN )
        return 0;  

      return size - MBPacket.MBAP_HEADER_LEN;
   }   




  read8( index : number , len : number ) : number[]
  {
     index = this.checkUI(index);
     len = this.checkUI(len);

     this.validateDataArg( index , len );
    return this.$packer.readArrU8( index + MBPacket.DATA_OFFSET , len );    
  }
  read16( index : number , len : number ) : number[]
  {
    index = this.checkUI(index);
    len = this.checkUI(len);
    this.validateDataArg( index , len*2 );
    return this.$packer.readArrU16( index + MBPacket.DATA_OFFSET , len );
  }

  read8Buffer( index : number , len : number ) : ArrayBuffer
  {
     index = this.checkUI(index);
     len = this.checkUI(len);
     this.validateDataArg( index , len );
     
    return this.$packer.getCopyOfArrayBuffer( index + MBPacket.DATA_OFFSET , len );    
  }

  read16Buffer( index : number , len : number ) : ArrayBuffer
  {
  

    index = this.checkUI(index);
    len = this.checkUI(len);

    const byteLen = len * 2;

    this.validateDataArg( index  , byteLen );
    return this.$packer.getCopyOfArrayBuffer( index + MBPacket.DATA_OFFSET, byteLen );
  }


  readByte( index : number ) : number
  {
    index = this.checkUI(index);
    this.validateDataArg( index  , 1 );
    return this.$packer.readU8( index + MBPacket.DATA_OFFSET);    
  }

  readWord( index : number ) : number
  {
    index = this.checkUI(index);
    this.validateDataArg( index , 2 );
    return this.$packer.readU16( index + MBPacket.DATA_OFFSET );    
  }


  writeBuffer( index : number , data: ArrayBuffer    )
  {
    index = this.checkUI(index);
    this.validateDataArg( index , data.byteLength );
    this.$packer.setCopyOfArrayBuffer( index + MBPacket.DATA_OFFSET , data );

  }

  write8(  index : number , data : number[]  )
  {
    index = this.checkUI(index);


    this.validateDataArg( index , data.length );
    this.$packer.writeArrU8( index + MBPacket.DATA_OFFSET , data  );

    
  }

  write16(  index : number , data : number[] )
  {
       index = this.checkUI(index);

           this.validateDataArg( index , data.length * 2 );
           this.$packer.writeArrU16( index + MBPacket.DATA_OFFSET , data  );
 

    
  }

  writeByte(  index : number , byte : number  )
  {
    index = this.checkUI(index);
    this.validateDataArg( index , 1 );
    this.$packer.writeU8( index + MBPacket.DATA_OFFSET , byte  );
  }

  writeWord(  index : number , word : number  )
  {
    index = this.checkUI(index);
    this.validateDataArg( index , 2 );
    this.$packer.writeU16( index + MBPacket.DATA_OFFSET , word  );
  }


  readBits( index : number , count : number ) : boolean[]
  {
    index = this.checkUI(index);
    count = this.checkUI(count); 

    index +=  (MBPacket.DATA_OFFSET);

    return this.$packer.readBits( 0 , count , index );
 
  }

  writeBits(  index : number , data : boolean[]  )
  {
     index = this.checkUI(index);

     index +=  (MBPacket.DATA_OFFSET);

     this.$packer.writeBits( 0 , data , index );  

  }


 getCrc( dataSize : number ) : { result : boolean , packetCrcLo  : number , packetCrcHi : number , computeCrcLo  : number , computeCrcHi  : number } 
 {
    const  crc : { crcLo : number , crcHi : number } = this.calculateCrc( dataSize );  


    const crcLo =  this.$packer.readU8( dataSize + MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN ); 
    const crcHi =   this.$packer.readU8( dataSize + MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN + 1 );   

    let result : boolean = true;

    if( crc.crcLo != crcLo  )
    {
       result = false;  
    }

    if( result )
    {
       
       if( crc.crcHi != crcHi  )
       {
          result = false;  
       }

    }
    
    const rc : { result : boolean , packetCrcLo  : number , packetCrcHi : number , computeCrcLo  : number , computeCrcHi  : number } = {  

      result : result , 
      packetCrcLo : crcLo , 
      packetCrcHi : crcHi , 
      computeCrcLo : crc.crcLo , 
      computeCrcHi : crc.crcHi
    } 


    return rc; 
    
 }

 setCrc( dataSize : number ) : void
 {
     const  { crcLo  , crcHi  } = this.calculateCrc( dataSize );  
     this.$packer.writeU8( dataSize + MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN , crcLo  ); 
     this.$packer.writeU8( dataSize + MBPacket.HEADER_LEN + MBPacket.MBAP_HEADER_LEN + 1 , crcHi  );   
 }  


  private  checkUI( arg : number ) : number
  {
     return BBPacker.checkUI(arg);
  }

  private validateDataArg( index : number , size : number  ) : number
  {
      let sz = MBPacket.MAX_PACKET_DATA_LEN;  

      size = this.checkUI(size); 

       if( index > sz )
       {
           throw new RangeError(" Index > Packet data size"); 
       }
       else {

               sz = sz - index;
       }
   

       if( size > sz )
       {
          throw new RangeError(" Size > Packet data size");
       }  

      return size;
  }

 
 private $packer :BBPacker;
 
/* Table of CRC values for high–order byte */
private static readonly auchCRCHi : number [] = [
0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81,
0x40, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0,
0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01,
0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01, 0xC0, 0x80, 0x41,
0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81,
0x40, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01, 0xC0,
0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01,
0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40,
0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81,
0x40, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0,
0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01,
0xC0, 0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41,
0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81,
0x40, 0x01, 0xC0, 0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0,
0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01,
0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81, 0x40, 0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41,
0x00, 0xC1, 0x81, 0x40, 0x01, 0xC0, 0x80, 0x41, 0x01, 0xC0, 0x80, 0x41, 0x00, 0xC1, 0x81,
0x40
];


/* Table of CRC values for low–order byte */
private static readonly auchCRCLo : number[] = [
0x00, 0xC0, 0xC1, 0x01, 0xC3, 0x03, 0x02, 0xC2, 0xC6, 0x06, 0x07, 0xC7, 0x05, 0xC5, 0xC4,
0x04, 0xCC, 0x0C, 0x0D, 0xCD, 0x0F, 0xCF, 0xCE, 0x0E, 0x0A, 0xCA, 0xCB, 0x0B, 0xC9, 0x09,
0x08, 0xC8, 0xD8, 0x18, 0x19, 0xD9, 0x1B, 0xDB, 0xDA, 0x1A, 0x1E, 0xDE, 0xDF, 0x1F, 0xDD,
0x1D, 0x1C, 0xDC, 0x14, 0xD4, 0xD5, 0x15, 0xD7, 0x17, 0x16, 0xD6, 0xD2, 0x12, 0x13, 0xD3,
0x11, 0xD1, 0xD0, 0x10, 0xF0, 0x30, 0x31, 0xF1, 0x33, 0xF3, 0xF2, 0x32, 0x36, 0xF6, 0xF7,
0x37, 0xF5, 0x35, 0x34, 0xF4, 0x3C, 0xFC, 0xFD, 0x3D, 0xFF, 0x3F, 0x3E, 0xFE, 0xFA, 0x3A,
0x3B, 0xFB, 0x39, 0xF9, 0xF8, 0x38, 0x28, 0xE8, 0xE9, 0x29, 0xEB, 0x2B, 0x2A, 0xEA, 0xEE,
0x2E, 0x2F, 0xEF, 0x2D, 0xED, 0xEC, 0x2C, 0xE4, 0x24, 0x25, 0xE5, 0x27, 0xE7, 0xE6, 0x26,
0x22, 0xE2, 0xE3, 0x23, 0xE1, 0x21, 0x20, 0xE0, 0xA0, 0x60, 0x61, 0xA1, 0x63, 0xA3, 0xA2,
0x62, 0x66, 0xA6, 0xA7, 0x67, 0xA5, 0x65, 0x64, 0xA4, 0x6C, 0xAC, 0xAD, 0x6D, 0xAF, 0x6F,
0x6E, 0xAE, 0xAA, 0x6A, 0x6B, 0xAB, 0x69, 0xA9, 0xA8, 0x68, 0x78, 0xB8, 0xB9, 0x79, 0xBB,
0x7B, 0x7A, 0xBA, 0xBE, 0x7E, 0x7F, 0xBF, 0x7D, 0xBD, 0xBC, 0x7C, 0xB4, 0x74, 0x75, 0xB5,
0x77, 0xB7, 0xB6, 0x76, 0x72, 0xB2, 0xB3, 0x73, 0xB1, 0x71, 0x70, 0xB0, 0x50, 0x90, 0x91,
0x51, 0x93, 0x53, 0x52, 0x92, 0x96, 0x56, 0x57, 0x97, 0x55, 0x95, 0x94, 0x54, 0x9C, 0x5C,
0x5D, 0x9D, 0x5F, 0x9F, 0x9E, 0x5E, 0x5A, 0x9A, 0x9B, 0x5B, 0x99, 0x59, 0x58, 0x98, 0x88,
0x48, 0x49, 0x89, 0x4B, 0x8B, 0x8A, 0x4A, 0x4E, 0x8E, 0x8F, 0x4F, 0x8D, 0x4D, 0x4C, 0x8C,
0x44, 0x84, 0x85, 0x45, 0x87, 0x47, 0x46, 0x86, 0x82, 0x42, 0x43, 0x83, 0x41, 0x81, 0x80,
0x40
]; 

 private calculateCrc( dataSize : number  ) : { crcLo : number , crcHi : number }
 {
       
   let crcLo  = 0xFF 
   let crcHi  = 0xFF; 
  

   const len = dataSize + MBPacket.HEADER_LEN;


   function calc( indx : number ,  data : number ) : boolean
   {
/*
    i = crcLo ^ *buf++ ; 
    crcLo = crcHi ^ auchCRCHi[i] ;
    crcHi = auchCRCLo[i] ;

*/

     const index = (crcLo ^ data) & 0xFF;
     crcLo = (crcHi ^  MBPacket.auchCRCHi[index]) & 0xFF; 
     crcHi =  MBPacket.auchCRCLo[index];


      return true;
   }


   this.$packer.forAllUint8( calc , MBPacket.MBAP_HEADER_LEN , len ); 
   
    

    return { crcLo : crcLo , crcHi : crcHi };
 }



}

