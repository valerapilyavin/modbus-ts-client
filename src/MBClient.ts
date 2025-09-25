import { MBNetClient } from "./MBNetClient.js"
import { MBRtuOverNetClient } from "./MBRtuOverNetClient.js"
import { MBSerialClient } from "./MBSerialClient.js"
import { MBClientInterface } from "./MBClientInterface.js"

export { MBClientInterface } from './MBClientInterface.js';


/**
 *   @see import(./MBClientInterface.js) for timeout parameter limiters and defaults
*/
export namespace MBClient
{

   export type Tcp = {
     readonly type: 'Tcp'
       
       /** IPv4 or IPv6 */
       remoteIp : string
       remotePort : number
      
       /** IPv4 or IPv6 */  
       localIp ? : string
       localPort ? : number

       /** How many microseconds are we trying to connect to the server */
       connectTimeout ? : number

       /** If at least one byte is received, then how many microseconds do we wait for the next portion of data */
       interFrameTimeout ? : number 

       /** How many milliseconds to wait for at least a byte of data to be received */
       rdTimeout ? : number 

       /** How many milliseconds to wait to send all data */
       wrTimeout ? : number  

       /** Send a request and wait for a response sequentially */
       syncMode ? : boolean

       /** Enable/Disable Nagle's algorithm  Default : enable */ 
       nagle ? : boolean

       /** Enable keep-alive functionality, and set the initial delay before the first keepalive probe is sent on an idle socket.  */
       keepAlIveinitialDelay ? : number   

       /** Close event timeout */
       closeTimeout ? : number  
        
       /** Close all requests in the queue */   
       closeQueueAtError ? : boolean

   }

   export type RtuOverTcp = {
      readonly type: 'RtuOverTcp'  
       
       /** IPv4 or IPv6 */           
       remoteIp : string
       remotePort : number
         
       /** IPv4 or IPv6 */  
       localIp ? : string
       localPort ? : number

       /** How many microseconds are we trying to connect to the server */
       connectTimeout ? : number

       /** After what number of microseconds to determine the end of the packet if the command class cannot determine the end of the packet */ 
       interFrameTimeout ? : number 

       /** How many milliseconds to wait for at least a byte of data to be received */
       rdTimeout ? : number 

       /** How many milliseconds to wait to send all data */
       wrTimeout ? : number    

       /** Enable/Disable Nagle's algorithm  Default : enable */ 
       nagle ? : boolean

       /** Enable keep-alive functionality, and set the initial delay before the first keepalive probe is sent on an idle socket.  */
       keepAlIveinitialDelay ? : number   

       /** Close event timeout */
       closeTimeout ? : number

       /** Close all requests in the queue */ 
       closeQueueAtError ? : boolean
   }

   export type Udp = {
     readonly type: 'Udp'

       /** IPv4 or IPv6 */  
       remoteIp : string
       remotePort : number

       /** IPv4 or IPv6 */  
       localIp ? : string
       localPort ? : number

       /** If at least one byte is received, then how many microseconds do we wait for the next portion of data */
       interFrameTimeout ? : number 

       /** How many milliseconds to wait for at least a byte of data to be received */
       rdTimeout ? : number 

       /** How many milliseconds to wait to send all data */
       wrTimeout ? : number

       /** Send a request and wait for a response sequentially */
       syncMode ? : boolean    

        /** Close event timeout */ 
        closeTimeout ? : number

        /** Close all requests in the queue */ 
        closeQueueAtError ? : boolean

   }

   export type RtuOverUdp = {
    readonly type: 'RtuOverUdp'

       /** IPv4 or IPv6 */  
       remoteIp : string
       remotePort : number
       
       /** IPv4 or IPv6 */  
       localIp ? : string
       localPort ? : number

       /** After what number of microseconds to determine the end of the packet if the command class cannot determine the end of the packet */ 
       interFrameTimeout ? : number 

       /** How many milliseconds to wait for at least a byte of data to be received */
       rdTimeout ? : number 

       /** How many milliseconds to wait to send all data */
       wrTimeout ? : number    

       /** Close event timeout */
       closeTimeout ? : number 

       /** Close all requests in the queue */
       closeQueueAtError ? : boolean
   }

   export type Serial = {  
    readonly type: 'Serial'
    port : string
    baud : number

    /** After what number of microseconds to determine the end of the packet if the command class cannot determine the end of the packet */ 
    interFrameTimeout ? : number 

    /** How many milliseconds to wait for at least a byte of data to be received */
    rdTimeout ? : number 

    /** How many milliseconds to wait to send all data */
    wrTimeout ? : number    

    /** Close event timeout */
    closeTimeout ? : number

    /** Close all requests in the queue */
    closeQueueAtError ? : boolean
   }


}


export class MBClient {


  /**
   * Сreate an interface for working with the modbus line
   *  @see import(./MBClientInterface.js)#MBClientInterface 
   * @example
   *  async function test()
   *  {
   * 
   *   const deviceID = 1; // 
   *   const registerAddress1 = 1;
   *   const registerQuantity1 = 2;
   *   const registerAddress2 = 1;
   *   const registerQuantity2 = 2;
   *   const syncMode = false;
   *   let _if : MBClientInterface;  
   *
   *  try 
   *  {
   *       _if =  MBClient.create(  { type : "Tcp" , remoteIp : "127.0.0.1", remotePort : 502 , syncMode : syncMode }  );
   *
   *      const data1 : MBReadHoldingRegistersX03.Data = {
   *         address : registerAddress1,
   *         quantity : registerQuantity1
   *      }
   *
   *       const wrPacker = new BBPacker( 4 , {littleEndian:false} ) ;
   *
   *       wrPacker.writeU16(0,registerAddress2);
   *       wrPacker.writeU16(2,registerQuantity2);  
   *
   *      const data2 : MBRaw.Data = {
   *         functionCode : 0x03,
   *         value : wrPacker
   *      }
   *
   *      const req1 = _if.fetch<MBReadHoldingRegistersX03>( new  MBReadHoldingRegistersX03(deviceID,data1) );  
   *
   *      const req2 = _if.fetch<MBRaw>( new  MBRaw(deviceID,data2) );  
   *
   *      const res1 : MBReadHoldingRegistersX03  =  await req1;  
   *
   *      let arr =  res1.value;
   *     
   *      console.log("itemsNumber = ",arr.length);
   *    
   *      for( let i = 0 ; i < arr.length ; i++ ) 
   *       {
   *          const valueStr =  `value[${i}] = 0x${arr[i].toString(16).padStart(4,'0')}`;  
   *          console.log(valueStr);  
   *       }            
   *
   *      console.log("------------------"); 
   *
   *      const res2 : MBRaw  =  await req2;  
   *
   *      const rdPacker =  res2.bufferValue;
   *     
   *      console.log("itemsNumber = ",rdPacker.getNumber16(1));
   *    
   *      function print(index : number ,data : number) : boolean 
   *      {
   *         const valueStr =  `value[${index}] = 0x${data.toString(16).padStart(4,'0')}`; 
   *         console.log(valueStr);   
   *         return true;
   *      }  
   *
   *      rdPacker.forAllUint16(  print , 1  ); 
   *  }
   *  finally {
   *       _if?.close();
   * }
  *}
  */
  static create(  type : MBClient.Tcp | MBClient.Udp | MBClient.RtuOverTcp | MBClient.RtuOverUdp | MBClient.Serial  ) : MBClientInterface
  {
     let _if :  MBClientInterface;  

       switch(type.type)
       {
          case 'Tcp':
           
              _if = new MBNetClient( 'TCP' , {   
                      remoteIp : type.remoteIp,
                      remotePort : type.remotePort,
                      localIp  : type.localIp,
                      localPort  : type.localPort,
                      connectTimeout  : type.connectTimeout,
                      interFrameTimeout  : type.interFrameTimeout,
                      rdTimeout  : type.rdTimeout , 
                      wrTimeout  : type.wrTimeout,    
                      syncMode  : type.syncMode,
                      nagle  : type.nagle,
                      keepAlIveinitialDelay : type.keepAlIveinitialDelay,  
                      closeTimeout : type.closeTimeout,
                      closeQueueAtError : type.closeQueueAtError

              });   

            break;

          case 'RtuOverTcp':
              _if = new MBRtuOverNetClient( 'TCP' , {   
                      remoteIp : type.remoteIp,
                      remotePort : type.remotePort,
                      localIp  : type.localIp,
                      localPort  : type.localPort,
                      connectTimeout  : type.connectTimeout,
                      interFrameTimeout  : type.interFrameTimeout,
                      rdTimeout  : type.rdTimeout , 
                      wrTimeout  : type.wrTimeout,    
                      nagle  : type.nagle,
                      keepAlIveinitialDelay : type.keepAlIveinitialDelay,
                      closeTimeout : type.closeTimeout,
                      closeQueueAtError : type.closeQueueAtError   

              });   

            break;

          case 'Udp':
              _if = new MBNetClient( 'UDP' , {   
                      remoteIp : type.remoteIp,
                      remotePort : type.remotePort,
                      localIp  : type.localIp,
                      localPort  : type.localPort,
                      interFrameTimeout  : type.interFrameTimeout,
                      rdTimeout  : type.rdTimeout , 
                      wrTimeout  : type.wrTimeout,    
                      syncMode  : type.syncMode,
                      closeTimeout : type.closeTimeout,
                      closeQueueAtError : type.closeQueueAtError
              });   

            break;

          case 'RtuOverUdp':
              _if = new MBRtuOverNetClient( 'UDP' , {   
                      remoteIp : type.remoteIp,
                      remotePort : type.remotePort,
                      localIp  : type.localIp,
                      localPort  : type.localPort,
                      interFrameTimeout  : type.interFrameTimeout,
                      rdTimeout  : type.rdTimeout , 
                      wrTimeout  : type.wrTimeout, 
                      closeTimeout : type.closeTimeout,
                      closeQueueAtError : type.closeQueueAtError   
              });   

            break;

          case 'Serial':

            _if = new MBSerialClient( {
                  port : type.port,
                  baud : type.baud,
                  interFrameTimeout  : type.interFrameTimeout , 
                  rdTimeout  : type.rdTimeout , 
                  wrTimeout  : type.wrTimeout,
                  closeTimeout : type.closeTimeout,
                  closeQueueAtError : type.closeQueueAtError   
            }); 

            break;
          default :
              throw new Error("MBClient: Unknown input type");    
           break;  


       }    

      return _if; 
  } 

}





