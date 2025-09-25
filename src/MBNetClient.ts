import { MbCmdInterface } from "./MBCmd.js"
import {MBNetFactory , MBNetInterface , MBNet } from "./MBNet.js"
import { MBPQueue } from "./MBPQueue.js"
import { MBPacket } from "./MBPacket.js"
import { MBError } from "./MBErrors.js"
import { MBClientInterface , MB_DEFAULT_MBAP_INTER_FRAME_TIMEOUT , MB_DEFAULT_MBAP_WR_TIMEOUT , MB_DEFAULT_MBAP_RD_TIMEOUT ,  mbMinMaxTimeout, mbMinMaxFrameTimeout } from "./MBClientInterface.js"


namespace MBPacketReader
{
   export type Key = number
   export type Value = ( data : MBPacket | Error | null ) => void

}  


class MBPacketReader
{
   

   on(  id : MBPacketReader.Key , value : MBPacketReader.Value  )
   {
        this.$data.set(id, value);
   } 

   off(  id : MBPacketReader.Key  )
   {
      this.$data.delete(id);
   } 


   push(  data : Buffer | Error  ) : void
   {
      try { 

            


            if( data instanceof Error  )
            {
                 this._notify( -1 , data );
                 this.reset( true );
                 return;       
            }      

            this._notify( -1 , null );  



            let dataSize = data.length;
            let dataIndex = 0;
           
            while( dataSize )
            {
               let packetSize = this.$packet.getPushedSize( true );

               if( packetSize < MBPacket.MBAP_HEADER_LEN )
               {
                   const  headerRest = MBPacket.MBAP_HEADER_LEN - packetSize; 

                   if( dataSize < headerRest )
                   {
                      dataSize = 0; 
                      this.$packet.pushBuffer(  data , dataSize );
                      return;

                   }else {
                            dataSize = dataSize - headerRest;
                            dataIndex =  headerRest;
                            this.$packet.pushBuffer(  data , headerRest );

                                
                            this.$packetId    = this.$packet.MBAPTransactionId;
                            const prot        = this.$packet.MBAPProtocolId;
                            this.$packetLen   = this.$packet.MBAPMessageLength;


                            if( prot != 0 )
                            {
                                 this._notify( -1 , this._err( { title : "Read error" , detail : `MBAPProtocolIdentifier(${prot}) != 0` }  ) );
                                 this.reset( true );
                                 return;       
                            } 
                            

                            if( this.$packetLen >  MBPacket.MBAP_MAX_PACKET_DATA_LEN )
                            {
                                 this._notify( -1 , this._err( { title : "Read error" , detail : `MBAPMessageLength(${this.$packetLen}) > ${MBPacket.MBAP_MAX_PACKET_DATA_LEN}` }  ) );
                                 this.reset( true );
                                 return;       

                            }


                            if( this.$packetLen <  MBPacket.MBAP_MIN_PACKET_DATA_LEN )
                            {
                                this._notify( -1 , this._err( { title : "Read error" , detail : `MBAPMessageLength(${this.$packetLen}) < ${MBPacket.MBAP_MIN_PACKET_DATA_LEN}` }  ) );
                                this.reset( true );
                                 return;       

                            }


                   }

               }

               if( dataSize )
               {
                  if(  dataSize >= this.$packetLen  )
                  {
                       this.$packet.pushBuffer(  data , this.$packetLen , dataIndex );
                       dataSize -= this.$packetLen;                    
                       dataIndex += this.$packetLen;
                       this.$packetLen = 0;

                       this._notify( this.$packetId , this.$packet );
                       this.$packet.resetPush(true); 
                    
                  }  
                  else {

                         this.$packet.pushBuffer(  data , dataSize , dataIndex );
                         this.$packetLen -= dataSize;  
                         return;
                  }
                  

               }

               
            }//while( sizeSize )


         }catch( error )
         {
                 this._notify( -1 , <Error>error );
                 this.reset( true );            
         }

   }

   reset( item : boolean  )
   {
      if( item )
         this.$data.clear();

      this.$idCounter = 0;

      this.$packet.resetPush(true);
      this.$packetId = 0;
      this.$packetLen  = 0;

   }

   get id() : number 
   {
      if( this.$idCounter >= 0xFFFF )
      {
         this.$idCounter = 0;
         return 0;
      }

     return this.$idCounter++; 

   }


   private _notify( id : number , data : MBPacket | Error | null ) : boolean
   {
      let rc = false;  

       function  elments(value : MBPacketReader.Value , key : number, map:Map<MBPacketReader.Key,MBPacketReader.Value>) : void {

          try {
                 if( id < 0 )
                 {
                    value( data );
                    rc = true;
                 }
                 else if( id == key )
                 {
                    value( data );
                    rc = true;
                 }

          }catch(e){} 
            
         }

       this.$data.forEach(elments);
      

      return rc;  
   } 

  private _err( value : { title : string , detail ? : string  }   ) : MBError
  {

        return new MBError( { type : 'cmd' ,  title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

  }

  private $data : Map<MBPacketReader.Key,MBPacketReader.Value> = new Map<MBPacketReader.Key,MBPacketReader.Value>();

  private $packet : MBPacket = new MBPacket(); 
  private $idCounter = 0;

  private $packetId : number = 0;
  private $packetLen : number = 0;

}



/************************************************************************************************************/
/************************************************************************************************************/
/************************************************************************************************************/





namespace MBNetClientASync
{
	export type CArg = MBNetFactory.CArg & { interFrameTimeout ? : number , rdTimeout ? : number , wrTimeout ? : number , syncMode ? : boolean , closeQueueAtError ? : boolean }
}



class MBNetClientASync implements MBClientInterface {

   constructor( type : MBNet.ConnectionType , value : MBNetClientASync.CArg )
   {
       this.$lineType = type;


       if( typeof value.interFrameTimeout  == 'number' )
       {

          this.$interFrameTimeout = mbMinMaxFrameTimeout( value.interFrameTimeout );
          

       }  

       if( typeof value.rdTimeout  == 'number' )
       {
          this.$rdTimeout =  mbMinMaxTimeout( value.rdTimeout );

       }  

       if( typeof value.wrTimeout  == 'number' )
       {
          this.$wrTimeout =   mbMinMaxTimeout(value.wrTimeout );

       }  

      if( typeof value.closeQueueAtError == 'boolean' )
      {
         this.$closeQueueAtError = value.closeQueueAtError;
      } 


       this.$socket = MBNetFactory.create( type , value );
         

   }

   

 
    async fetch<T extends MbCmdInterface>( cmd : T , timeout ? : { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number ) : Promise<T>
    {  

       const closeState = this.$closeState; 

       return  this.$queueASync.addASync<T>(  async () : Promise<T> => {   
    
        try {

               
             if( this.$destroyed )
              {
                 throw this._errCmd( { title : "Fetch error" , 
                        detail: "Port closed"}  );
              }  



              let _rdTimeout =  this.$rdTimeout;
              let _wrTimeout =  this.$wrTimeout;
              let _interFrameTimeout = this.$interFrameTimeout;

             if( typeof timeout != 'undefined'  )
             {

                  if( typeof timeout == 'number'  )
                  {
 
                        _rdTimeout =   mbMinMaxTimeout(timeout  );


                  }
                  else if( typeof timeout == 'object' )
                  {

                       if( typeof timeout.rdTimeout == 'number'  )
                       {
                          _rdTimeout =   mbMinMaxTimeout(timeout.rdTimeout );

                       } 


                       if( typeof timeout.wrTimeout == 'number'  )
                       {
                          _wrTimeout =  mbMinMaxTimeout( timeout.wrTimeout );

                       } 


                       if( typeof timeout.interFrameTimeout == 'number'  )
                       {
                          _interFrameTimeout = mbMinMaxFrameTimeout(  timeout.interFrameTimeout );

                       } 



                  }



             }
                  
              this.$socket.addReadHandler( (data : Buffer | Error  ) : void => { this.$packetReader.push( data )  } ) 

                let rc : { promise : Promise<void> , startTimeout: ( ) => void  }

                await  this.$queueSync.addSync<T>( async () : Promise<T> => {


                          const transactionId = this.$packetReader.id;
                          this.$packet.MBAPTransactionId = transactionId;
                          this.$packet.MBAPProtocolId    = 0;

               

                          const buffer : Buffer =  cmd.getTxBuffer( this.$packet , true ); 

                     
                        
                           await this.$socket.open(closeState);
                    
                          const deviceID = cmd.deviceID;

                          if(  deviceID != 0 )
                          {
                             rc  =  this._read( cmd  ,  transactionId ,  _rdTimeout , _interFrameTimeout,closeState);
                          }
                          else {
                                  rc = { promise : Promise.resolve() ,  startTimeout : () => {}  };
                          }

                          await this._write( buffer , _wrTimeout , closeState ); 
               
                          if( deviceID != 0  )
                          {
                             rc.startTimeout();
                          }

                         return cmd; 
                       
                  }); 
               



                     await rc!.promise;  

             
        
           }catch( err )
           {

               if( this.$closeQueueAtError )
               {
                       this.$closeState.closed = true;
                       this.$closeState = {closed : false}  
               }

               await  this.$socket.close(); 

               let functionCode = -1;
               let deviceID = -1; 

               try {
                        functionCode = cmd.functionCode; 
                        deviceID  = cmd.deviceID;
 
               }catch(e)
               {

               }

        	   return Promise.reject( MBError.add( err as Error , { type : 'cmd' , title : "Fetch error" , lineType : this.$lineType ,  className : this.constructor.name , FC : functionCode , DI : deviceID }  )  );
           }  
 
        return cmd;  

            
       })  

    }

            
    async close( sync ? : boolean ) : Promise<void>
    {
      this.$closeState.closed = true;
      this.$closeState = {closed : false}

      await  this.$socket.close();

      if( typeof sync == 'boolean' )
      {
        if( sync == true ) {
           return  this.$queueASync.addSync<void>( () : Promise<void> => {
                return Promise.resolve();  
           });
         }  

      } 

    }

    destroy( sync ? : boolean  ) : Promise<void>
    {
       this.$destroyed = true;  
       return this.close( sync ); 
    }

        
 
    get closed() : Promise<boolean>
    {
    	return this.$socket.closed;
    }

   private _write( buffer : Buffer , timeout : number , closeState : {closed:boolean} ) : Promise<void>
   {
       if( closeState.closed  )
       {
          return Promise.reject( this._errLine( { title : "Write error" , 
                        detail: "Socket closed"} ));

       }  
   
       return this.$socket.write( buffer , timeout , closeState ); 
   } 

   private _read( cmd : MbCmdInterface ,  id : number ,  timeout : number , interFrameTimeout : number , closeState : {closed:boolean} ) : { promise : Promise<void> , startTimeout: ( ) => void }
   {
      
      let rc : { promise : Promise<void> , startTimeout: ( ) => void  } = { promise: Promise.resolve() , startTimeout : () : void => {  } };         
        


     rc.promise = new Promise<void>((resolve, reject) => {
      
             let timeoutId : NodeJS.Timeout | null = null; 
             let interFrameTimeoutID : NodeJS.Timeout | null = null;


            if( closeState.closed  )
              {
                  reject( this._errLine( { title : "Read error" , 
                            detail: "Socket closed"} ));
                  return;

              }  

               const timeoutCallback = () : void =>
               {
                  

                  let err : MBError;  

                  if( timeoutId !== null )
                  {

                  err = this._errTO( { title : "Read timeout" , 
                        detail: `Timeout = ${timeout}`}  );
                  }
                  else if( interFrameTimeoutID !== null )
                  {
                    err = this._errTO( { title : "Read inter frame timeout" , 
                          detail: `Timeout = ${interFrameTimeout}`}  );

                  }
                  else {
                        err = this._errTO( { title : "Read timeout" } );
                  }

                  clear();
                  reject( err );

               } 



              let rejected = false;

              rc.startTimeout = () => {
              
                     if( (rejected == false) && ( interFrameTimeoutID === null  ) )
                     { 
                             timeoutId =  setTimeout(timeoutCallback , timeout );  
                     }
              }



              // null - haz some data
              // MBPacket - modbus packet
              // Error  
              const  read = (  data : MBPacket | Error | null ) : void =>
               {


                  if( timeoutId !== null  )
                   {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                   }


                  if( interFrameTimeoutID !== null  )
                   {
                       clearTimeout(interFrameTimeoutID);
                       interFrameTimeoutID = null;
                   }

                  if( closeState.closed  )
                    {
                      clear();   
                      reject( this._errLine( { title : "Read error" , 
                               detail: "Socket closed"} ));
                      return;

                    }  



                     if(  data === null  )
                     {
                                        
                         interFrameTimeoutID =  setTimeout(timeoutCallback , interFrameTimeout );

                        return;
                     } 


                     if( data instanceof Error  )
                     {
                         clear();
                         reject(data);
                         return;
                     }
                     
                    try {

                             cmd.setRxBuffer( data , true ); 
                             clear();
                             resolve();

                    }catch( e )
                    {
                       clear();
                       reject(e); 
                    } 
               } 



               const clear = (  ): void =>
               {
                  rejected = true; 

                  if( timeoutId !== null  )
                   {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                   }


                  if( interFrameTimeoutID !== null  )
                   {
                       clearTimeout(interFrameTimeoutID);
                       interFrameTimeoutID = null;
                   }


                  this.$packetReader.off( id  );                     
               } 
           

                this.$packetReader.on( id , read );
           

      });


      return rc;
   

   } 

private _errLine( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' ,  lineType : this.$lineType ,  title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


 private _errCmd( value : { title : string , detail ? : string  }  ) : MBError.CArg
 {
   return { type : 'cmd' , lineType : this.$lineType , title : value.title , 
                        detail: value.detail , className : this.constructor.name  };

 }

private _errTO( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'timeout' , lineType : this.$lineType , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


private $interFrameTimeout  : number = MB_DEFAULT_MBAP_INTER_FRAME_TIMEOUT; 
private $wrTimeout  : number = MB_DEFAULT_MBAP_WR_TIMEOUT;
private $rdTimeout  : number = MB_DEFAULT_MBAP_RD_TIMEOUT;

private $socket : MBNetInterface ;
private $queueSync : MBPQueue = new MBPQueue();
private $queueASync : MBPQueue = new MBPQueue();


private $packet : MBPacket = new MBPacket();

private $packetReader : MBPacketReader = new MBPacketReader();
private $lineType : MBNet.ConnectionType;
private $autoOpen = true;
private $closeState = { closed: false };
private $closeQueueAtError = false;
private $destroyed = false;

}

/************************************************************************************************************/
/************************************************************************************************************/
/************************************************************************************************************/

class MBNetClientSync implements MBClientInterface {

   constructor( type : MBNet.ConnectionType , value : MBNetClientASync.CArg )
   {
       this.$lineType = type;


       if( typeof value.interFrameTimeout  == 'number' )
       {

          this.$interFrameTimeout =  mbMinMaxFrameTimeout( value.interFrameTimeout );
          

       }  

       if( typeof value.rdTimeout  == 'number' )
       {
          this.$rdTimeout =  mbMinMaxTimeout( value.rdTimeout );

       }  

       if( typeof value.wrTimeout  == 'number' )
       {
          this.$wrTimeout =  mbMinMaxTimeout( value.wrTimeout );

       }  

      if( typeof value.closeQueueAtError == 'boolean' )
      {
         this.$closeQueueAtError = value.closeQueueAtError;
      } 

       this.$socket = MBNetFactory.create( type , value );
         

   }

   

 
    fetch<T extends MbCmdInterface>( cmd : T , timeout ? : { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number ) : Promise<T>
    {
    
       const closeState = this.$closeState;

       return  this.$queue.addSync<T>(  async () : Promise<T> => {   
    
        try {

             if( this.$destroyed )
              {
                 throw this._errCmd( { title : "Fetch error" , 
                        detail: "Port closed"}  );
              }  

              let _rdTimeout =  this.$rdTimeout;
              let _wrTimeout =  this.$wrTimeout;
              let _interFrameTimeout = this.$interFrameTimeout;

             if( typeof timeout != 'undefined'  )
             {

                  if( typeof timeout == 'number'  )
                  {
 
                        _rdTimeout =  mbMinMaxTimeout( timeout );


                  }
                  else if( typeof timeout == 'object' )
                  {

                       if( typeof timeout.rdTimeout == 'number'  )
                       {
                          _rdTimeout =  mbMinMaxTimeout( timeout.rdTimeout );

                       } 


                       if( typeof timeout.wrTimeout == 'number'  )
                       {
                          _wrTimeout =  mbMinMaxTimeout( timeout.wrTimeout );

                       } 


                       if( typeof timeout.interFrameTimeout == 'number'  )
                       {
                          _interFrameTimeout =  mbMinMaxFrameTimeout( timeout.interFrameTimeout );

                       } 



                  }



             }

               const id = this._id; 
               this.$packet.MBAPTransactionId = id;
               this.$packet.MBAPProtocolId    = 0;

               

               const buffer : Buffer =  cmd.getTxBuffer( this.$packet , true ); 

               await this.$socket.open(closeState);
                   


               await this._write( buffer , _wrTimeout , closeState ); 
               
               if( cmd.deviceID != 0 )
               {
                 await this._read( id ,  _rdTimeout , _interFrameTimeout , closeState );   
                 cmd.setRxBuffer( this.$packet , true );  
               }

           }catch( err )
           {
               if( this.$closeQueueAtError )
               {
                       this.$closeState.closed = true;
                       this.$closeState = {closed : false}  
               }

               await this.$socket.close();

              let functionCode = -1;
               let deviceID = -1; 

               try {
                        functionCode = cmd.functionCode; 
                        deviceID  = cmd.deviceID;
 
               }catch(e)
               {

               }

               return Promise.reject( MBError.add( err as Error , { type : 'cmd' , title : "Fetch error" , lineType : this.$lineType ,  className : this.constructor.name , FC : functionCode , DI : deviceID  }  )  );
           }  
 
        return cmd;  

            
       })  

    }

    async close( sync ? : boolean ) : Promise<void>
    {
      this.$closeState.closed = true;
      this.$closeState = {closed : false}

      await  this.$socket.close();

      if( typeof sync == 'boolean' )
      {
        if( sync == true ) {
           return  this.$queue.addSync<void>( () : Promise<void> => {
                return Promise.resolve();  
           });
         }  

      } 

    }

    destroy( sync ? : boolean  ) : Promise<void>
    {
       this.$destroyed = true;  
       return this.close( sync ); 
    }


 
    get closed() : Promise<boolean>
    {
        return this.$socket.closed;
    }

   private _write( buffer : Buffer , timeout : number , closeState : { closed: boolean } ) : Promise<void>
   {
      if( closeState.closed )
       {
          return Promise.reject( this._errLine( { title : "Write error" , 
                        detail: "Socket closed"} ));

       }  

       return this.$socket.write( buffer , timeout , closeState ); 
   } 

   private _read( id : number ,    timeout : number , interFrameTimeout: number , closeState : { closed: boolean }) : Promise<void>
   {

      if( closeState.closed )
       {
          return Promise.reject( this._errLine( { title : "Read error" , 
                        detail: "Socket closed"} ));

       }  

       this.$packet.resetPush(true);   

       let header = false;       
       let packetLen = 0; 


               // null    - interFrameTimeout :  return true  -> resolve 
               // null    - interFrameTimeout :  return false -> reject
               // Buffer : return true  -> continue read , restart interfarame
               // Buffer : return false -> resolve 
               const read = ( data : Buffer | null ): boolean =>
               {
                    if( data === null )
                    {
                       return false; 
                    }   

                     
                       
                            try {     
                                  this.$packet.pushBuffer(  data );

                                }catch( err )
                                {
                                    throw this._errCmd( { title : "Read error" , detail : "Receive buffer overflow" }  );
                                } 

                               const rxSize = this.$packet.getPushedSize( true );

                               if(  header == false )
                               {
                                      if( rxSize >= MBPacket.MBAP_HEADER_LEN )
                                      {
                                                   
                                         if( id !=  this.$packet.MBAPTransactionId )
                                         {
                                            throw this._errCmd( { title : "Read error" , detail : `MBAPTransactionIdentifier(${this.$packet.MBAPTransactionId}) != ${id}` }  );

                                         } 

                                         if( this.$packet.MBAPProtocolId != 0  )
                                         {
                                            throw this._errCmd( { title : "Read error" , detail : `MBAPProtocolIdentifier(${this.$packet.MBAPProtocolId}) != 0` }  );

                                         } 

                                          
                                         packetLen = this.$packet.MBAPMessageLength;           

                                        
                                         if( packetLen >  MBPacket.MBAP_MAX_PACKET_DATA_LEN )
                                         {
                                           throw this._errCmd( { title : "Read error" , detail : `MBAPMessageLength(${packetLen}) > ${MBPacket.MBAP_MAX_PACKET_DATA_LEN}` }  );
                                         }


                                         if( packetLen <  MBPacket.MBAP_MIN_PACKET_DATA_LEN )
                                         {
                                            throw this._errCmd( { title : "Read error" , detail : `MBAPMessageLength(${packetLen}) < ${MBPacket.MBAP_MIN_PACKET_DATA_LEN}` }  );
                                         }
                                         
                                        header = true;
                                      }

                               } 

                               if( header == true  )
                               {
                                   const expectedSize = packetLen + MBPacket.MBAP_HEADER_LEN;

                                   if( rxSize >  expectedSize )
                                   {
                                       throw this._errCmd( { title : "Read error" , detail : `MBAPPacketSize(${rxSize}) > MBAPExpectedPacketSize(${expectedSize})` }  );
                                   }
                                   else if( rxSize == expectedSize  )
                                        {


                                          return false;     

                                        }



                               }   



  
                   return true;
               } 

       return  this.$socket.read( read , {timeout : timeout , interFrameTimeout : interFrameTimeout } , closeState );

   } 

   private get _id() : number 
   {
      if( this.$idCounter >= 0xFFFF )
      {
         this.$idCounter = 0;
         return 0;
      }

     return this.$idCounter++; 

   }

private _errCmd( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'cmd' ,  lineType : this.$lineType ,  title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }

private _errLine( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' ,  lineType : this.$lineType ,  title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


 private _errSTR( value : { title : string , detail ? : string  }  ) : MBError.CArg
 {
   return { type : 'cmd' , lineType : this.$lineType , title : value.title , 
                        detail: value.detail , className : this.constructor.name  };

 }
   


private $interFrameTimeout  : number = MB_DEFAULT_MBAP_INTER_FRAME_TIMEOUT; 
private $wrTimeout  : number = MB_DEFAULT_MBAP_WR_TIMEOUT;
private $rdTimeout  : number = MB_DEFAULT_MBAP_RD_TIMEOUT;

private $socket : MBNetInterface ;
private $queue : MBPQueue = new MBPQueue();
private $packet : MBPacket = new MBPacket();
private $idCounter = 0;
private $lineType : MBNet.ConnectionType
private $closeState = {closed:false};
private $closeQueueAtError = false;
private $destroyed = false;

}

/************************************************************************************************************/
/************************************************************************************************************/
/************************************************************************************************************/

export namespace MBNetClient
{
    export type CArg = MBNetClientASync.CArg
}


export class MBNetClient implements MBClientInterface {

   constructor( type : MBNet.ConnectionType , value : MBNetClient.CArg )
   {

      if( typeof value.syncMode == 'boolean'  )
       {
          if( value.syncMode == true ) 
          {
             this.$client = new MBNetClientSync( type , value  ); 
             return;   
          }
           
       }
 
       this.$client = new MBNetClientASync( type , value );  

   }

   


   fetch<T extends MbCmdInterface>( cmd : T ,  timeout ? : { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number ) : Promise<T>
    {  

      return this.$client.fetch( cmd , timeout );  

    }

    close( sync ? : boolean ) : Promise<void>
    {
       return this.$client.close(sync);   
    }

    destroy( sync ? : boolean  ) : Promise<void>
    {
       return this.$client.destroy(sync);   
 
    }

 
    get closed() : Promise<boolean>
    {
        return this.$client.closed;
    }


  private $client : MBClientInterface;
}




