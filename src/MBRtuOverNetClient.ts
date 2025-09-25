import { MbCmdInterface } from "./MBCmd.js"
import {MBNetFactory , MBNetInterface , MBNet } from "./MBNet.js"
import { MBPQueue } from "./MBPQueue.js"
import { MBPacket } from "./MBPacket.js"
import {  MBError } from "./MBErrors.js"
import { MBClientInterface , MB_DEFAULT_INTER_FRAME_TIMEOUT ,  MB_DEFAULT_RD_TIMEOUT , MB_DEFAULT_WR_TIMEOUT , mbMinMaxTimeout, mbMinMaxFrameTimeout } from "./MBClientInterface.js"


export namespace MBRtuOverNetClient
{
	export type CArg = MBNetFactory.CArg & { interFrameTimeout ? : number , rdTimeout ? : number , wrTimeout ? : number , closeQueueAtError ? : boolean  }
}



export class MBRtuOverNetClient implements  MBClientInterface{

   constructor( type : MBNet.ConnectionType , value : MBRtuOverNetClient.CArg )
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
 

          this.$wrTimeout = mbMinMaxTimeout( value.wrTimeout );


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
 
                        _rdTimeout =  mbMinMaxTimeout(timeout );


                  }
                  else if( typeof timeout == 'object' )
                  {

                       if( typeof timeout.rdTimeout == 'number'  )
                       {
                          _rdTimeout =  mbMinMaxTimeout(timeout.rdTimeout );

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
          
 

                 

               const buffer : Buffer =  cmd.getTxBuffer( this.$packet , false ); 
               
               
                await this.$socket.open(closeState);
 

               await this._write( buffer , _wrTimeout , closeState ); 
               
               if( cmd.deviceID != 0 )
               {
                  await this._read( cmd , _rdTimeout , _interFrameTimeout , closeState );   
                  cmd.setRxBuffer( this.$packet , false );  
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

   private _write( buffer : Buffer , timeout : number , closeState : {closed:boolean} ) : Promise<void>
   {
      if( closeState.closed )
       {
          return Promise.reject( this._errLine( { title : "Write error" , 
                        detail: "Socket closed"} ));

       }  


       return this.$socket.write( buffer , timeout , closeState ); 
   } 

   private _read( cmd : MbCmdInterface , timeout : number , interFrameTimeout : number , closeState : {closed:boolean}) : Promise<void>
   {

      if( closeState.closed )
       {
          return Promise.reject( this._errLine( { title : "Read error" , 
                        detail: "Socket closed"} ));

       }  
         

       this.$packet.resetPush(false);      

               // null    - interFrameTimeout :  return true  -> resolve 
               // null    - interFrameTimeout :  return false -> reject
               // Buffer : return true  -> continue read , restart interfarame
               // Buffer : return false -> resolve 
               const read = ( data : Buffer | null ): boolean =>
               { 
                 

                    if( data === null )
                    {
                       return true;
                    }   

                          try {    
                       
                                  this.$packet.pushBuffer(  data );     

                              }catch( error )
                              {
                                 throw this._errCmd( { title : "Read error" , detail : "Receive buffer overflow" }  );
                              } 
                
                               if( cmd.rxHelper(this.$packet,false) )
                               {
                                  return false;
                               } 
                              
 

                   return true;
               } 

       return  this.$socket.read( read , {timeout : timeout , interFrameTimeout : interFrameTimeout } , closeState );

   } 

private _errLine( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' ,  lineType : this.$lineType ,  title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }

private _errCmd( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' ,  lineType : this.$lineType ,  title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }

 private _errSTR( value : { title : string , detail ? : string  }  ) : MBError.CArg
 {
   return { type : 'cmd' , lineType : this.$lineType , title : value.title , 
                        detail: value.detail , className : this.constructor.name  };

 }



private $interFrameTimeout  : number = MB_DEFAULT_INTER_FRAME_TIMEOUT; 
private $rdTimeout  : number = MB_DEFAULT_RD_TIMEOUT;
private $wrTimeout  : number = MB_DEFAULT_WR_TIMEOUT;

private $socket : MBNetInterface ;
private $queue : MBPQueue = new MBPQueue();
private $packet : MBPacket = new MBPacket();
private $lineType : MBNet.ConnectionType;
private $closeState = { closed : false  };
private $closeQueueAtError = false;
private $destroyed = false;

}
