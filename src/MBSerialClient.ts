
import { SerialPort  } from 'serialport'
import { MbCmdInterface } from "./MBCmd.js"
import { MBPQueue } from "./MBPQueue.js"
import { MBPacket } from "./MBPacket.js"
import {  MBError } from "./MBErrors.js"
import { MBClientInterface , MB_CLOSE_TIMEOUT , MB_DEFAULT_INTER_FRAME_TIMEOUT ,  MB_DEFAULT_RD_TIMEOUT , MB_DEFAULT_WR_TIMEOUT,  
         mbMinMaxTimeout, mbMinMaxFrameTimeout } from "./MBClientInterface.js"


export namespace MBSerialClient {

   export type CArg = {
                         port : string,
                         baud : number
                         interFrameTimeout ? : number , 
                         rdTimeout ? : number , 
                         wrTimeout ? : number    
                         closeTimeout ? : number
                         closeQueueAtError ? : boolean 

      }
      

}



export class MBSerialClient implements MBClientInterface {

   constructor( value : MBSerialClient.CArg  )
   {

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
 

          this.$wrTimeout =  mbMinMaxTimeout( value.wrTimeout );


       }  

         if( typeof value.closeTimeout == 'number'  )
         {
              this.$closeTimeout =  mbMinMaxTimeout(value.closeTimeout );            
         } 

      if( typeof value.closeQueueAtError == 'boolean' )
      {
         this.$closeQueueAtError = value.closeQueueAtError;
      } 


      this.$port = value.port;
      this.$baud = value.baud;



        
   }

static readonly POLL_MS = 30;


    fetch<T extends MbCmdInterface>( cmd : T , timeout ? : { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number ) : Promise<T>
    {


       const closeState = this.$closeState;
        
       return  this.$queue.addSync<T>( async () : Promise<T> => {   
    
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


          
        



        
                  await this._open(closeState); 
                       

                  const buffer : Buffer =  cmd.getTxBuffer( this.$packet , false ); 
 
                  await this._write( buffer ,  _wrTimeout , closeState); 
        
                  if( cmd.deviceID != 0  )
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

               await this._destroy();

               let functionCode = -1;
               let deviceID = -1; 

               try {
                        functionCode = cmd.functionCode; 
                        deviceID  = cmd.deviceID;
 
               }catch(e)
               {

               }

               return Promise.reject( MBError.add( err as Error , { type : 'cmd' , title : "Fetch error" , lineType : "COM" ,  className : this.constructor.name , FC : functionCode , DI : deviceID  }  )  );

           }  
 
           return cmd;  

            
       });  

    }


    async close( sync ? : boolean ) : Promise<void>
    {
      this.$closeState.closed = true;
      this.$closeState = {closed : false}  
      await  this._destroy();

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
     return this._closed;
   }


  async _open( closeState : { closed : boolean } ) : Promise<void>
  {
       
    
   

                 if( closeState.closed )
                 {
                    throw this._errLine( { title : "Open error" , 
                        detail: "Port closed"}  );
 
                 }

                 if(  this.$socket !== null )   
                 {

                     const closed = await this._closed;  

                        if( closeState.closed )
                        {
                              throw this._errLine( { title : "Open error" , 
                                detail: "Port closed"}  );
 
                        }

                         if(  closed == false  )
                           return ; 
                    

                 }


                 this.$socket =  new SerialPort({ path: this.$port,
                                                  baudRate: this.$baud,
                                                  autoOpen: false,
                                                  highWaterMark : 256,
                                                  endOnClose : true
                                              });
                 this.$socket.pause();  



                 this.$socket.on( 'error' ,  ( error : Error ) => {

               
                    });                            
   
                 this.$socket.on( 'close' ,  (  ) => {
                        this.$socket?.removeAllListeners();
                        this.$socket = null;
                          
                    });                            
                   
            return this.__open( closeState );   




  }
   

  private __open(closeState : { closed : boolean }) : Promise<void>
  {
      if( this.$socket === null  )
      {
           return Promise.reject(  this._errLine( { title : "Open error" , 
                        detail: "Port already closed"}  ));

      }  

      if( closeState.closed  )
      {
           return Promise.reject(  this._errLine( { title : "Open error" , 
                        detail: "Port closed"}  ));

      }  



      return new Promise<void>((resolve, reject) => {
      
            
            const errorCallback = ( value : Error ) : void =>
            {
               clear();
               reject( this._errLine( { title : "Open error" , 
                        detail: MBError.message(value) }  ));
 

            } 

            function openCallback(  ) : void
            {
               clear();
               resolve();
            } 

            const closeCallback = (  ) : void =>
            {
              clear();
              reject( this._errLine( { title : "Open error" , 
                        detail: "Port closed"}  ));

            } 
       

               const clear = (  ): void =>
               {
  
                   this.$socket?.off('close', closeCallback );
                   this.$socket?.off('open', openCallback );
                   this.$socket?.off('error', errorCallback );
                  

               } 
           

                

        
      
            try {     

                   this.$socket!.once('close', closeCallback );
                   this.$socket!.once('open', openCallback );
                   this.$socket!.once('error', errorCallback );

                   this.$socket!.open( );
              }catch( error ) {
                  clear();
                  reject( this._errLine( { title : "Open error" , 
                        detail: MBError.message(error as Error) }  ));

              }   

      });



  }


 


   private  _write( buffer : Buffer , timeout : number , closeState : { closed : boolean }) : Promise<void>
   {

      if( this.$socket === null )
      {
         return Promise.reject(  this._errLine( { title : "Write error" , 
                        detail: "Port already closed"}  ));

      } 
 
       if( closeState.closed )
       {
         return Promise.reject(  this._errLine( { title : "Write error" , 
                        detail: "Port closed"}  ));

       } 


 

      return new Promise<void>((resolve, reject) => {
      
               let timeoutId : NodeJS.Timeout | null = null; 

               function drainCallback(  ): void
               {
                     clear();       
                     resolve();
               } 

               const errorCallback = ( error : Error ) : void =>
               {
                  clear();       
                  reject( this._errLine( { title : "Write error" , 
                        detail: MBError.message(error) }  ));

               }

               const closeCallback = (  ) : void =>
               {
                  clear();       
                  reject( this._errLine( { title : "Write error" , 
                           detail: "Port closed"}  ));
               }

               const timeoutCallback = (  ) : void =>
               {
                  clear();       
                  reject(  this._errTO( { title : "Write timeout" , 
                        detail: `Timeout = ${timeout}` }  ));

               }
  

               const clear = (  ): void =>
               {
                  if( timeoutId !== null  )
                   {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                   }


                     this.$socket?.off('close', closeCallback);
                     this.$socket?.off('error', errorCallback);
                     this.$socket?.off('drain', drainCallback);
                  
               } 


                 try {

                          this.$socket!.once('close', closeCallback);
                          this.$socket!.once('error', errorCallback);
                          this.$socket!.once('drain', drainCallback);

                          if( this.$socket!.write( buffer , "binary" ) == true )
                          {
                             clear();
                             resolve();
                             return;
                          }  
                          

                          timeoutId =  setTimeout(timeoutCallback , timeout ); 
             
                   }catch(  error  ) {
                       clear();                           
                       reject( this._errLine( { title : "Write error" , 
                          detail: MBError.message(error as Error) }  ));

                   }
            


      });

    

   } 
   
   private  _read(  cmd : MbCmdInterface ,  timeout : number , interFrameTimeout : number ,closeState : { closed : boolean }) : Promise<void>
   {

      if( this.$socket === null )
      {
         return Promise.reject(  this._errLine( { title : "Read error" , 
                        detail: "Port already closed"}  ));
      } 

       if( closeState.closed )
       {
         return Promise.reject(  this._errLine( { title : "Read error" , 
                        detail: "Port closed"}  ));

       } 



     


      return new Promise<void>((resolve, reject) => {
      
    
          let   hazData = false;

          this.$packet.resetPush(false);  

          const timeoutCallback = () : void => 
          {
             clear();
             reject(  this._errTO( { title : "Read timeout" , 
                        detail: `Timeout = ${timeout}` }  ));
              
          } 

          const errorCallback = ( error : Error ) : void =>
          {
             clear();
             reject( this._errLine( { title : "Read error" , 
                        detail: MBError.message(error) }  ));

          }

          const closeCallback = (  ) : void =>
          {
                  clear();       
                  reject( this._errLine( { title : "Read error" , 
                           detail: "Port closed"}  ));

          }
   
          let timeoutId : NodeJS.Timeout | null = null;     
          let frameTimeoutId : NodeJS.Timeout | null = null;

          const clear = ( ) : void =>
          {

 
             if( timeoutId !== null  )
             {
                clearTimeout(timeoutId);
                timeoutId = null;
             } 

             if( frameTimeoutId !== null )
             {
                clearTimeout(frameTimeoutId);
                frameTimeoutId = null;
             }

              this.$socket?.off('close', closeCallback);
              this.$socket?.off('error', errorCallback);
          } 



          const readTimeout = ( ) : void =>
          {

               if( this.$socket === null )
               {
                    clear();
                    reject( this._errLine( { title : "Read error" , 
                           detail: "Port closed"}  ));

                    return;
               }

               let data : Buffer | null;

               try { 

             
                     data = this.$socket.read();

                    if( data !== null  )
                    {
                       if( data.length == 0 )
                       {
                          data = null;
                       }            
                    } 

                   


                       if( data === null  ) 
                       {

                           if(  hazData == false  )
                           {
                               if( timeoutId === null  )
                               {
                                  timeoutId  =  setTimeout(timeoutCallback , timeout ); 
                               }

                                frameTimeoutId =  setTimeout(readTimeout , MBSerialClient.POLL_MS ); 
                                return; 
                           }
                           
                             clear();
                             resolve();
                
         
                       } 
                       else {

                               

                                if( timeoutId !== null ) { 
                                     clearTimeout(timeoutId);
                                     timeoutId = null;
                                 }
                               
                                
                                try {
                               
                                       this.$packet.pushBuffer(  data );  

                                    }catch( e )
                                    {
                                        clear();
                                        reject( this._errCmd( { title : "Read error" , detail : "Receive buffer overflow" }  )  ); 
                                        return;
                                    }

                                        

                                       if( cmd.rxHelper( this.$packet , false )  )
                                       {
                                              clear();
                                              resolve();
                                              return;
                                       }


                                if( hazData == false )
                                {
                                    hazData = true; 
                                    frameTimeoutId =  setTimeout(readTimeout , interFrameTimeout ); 
                                    return;
                                }
                            
                             clear();
                             resolve();

                           }
 

                }catch( err )
                {
                    clear();
                    reject( this._errLine( { title : "Read error" , 
                    detail: MBError.message(err as Error) }  ));  

               }

  
          }      



                          this.$socket!.once('close', closeCallback);
                          this.$socket!.once('error', errorCallback);
 
                                 
                          frameTimeoutId =  setTimeout(readTimeout , MBSerialClient.POLL_MS ); 
                                       


          
      });

    

   } 
 
  


private get _closed() : Promise<boolean>
  {
     if( this.$socket === null )
        return Promise.resolve( true );

           return  this.$closeQueue.addSync<boolean>( async () : Promise<boolean> => { 

                        if( this.$socket === null )
                            return true;
                    
                  return false;   
          });    
  }  


 private _destroy(  ) : Promise<void> 
 {
      return  this.$closeQueue.addSync<void>( async () : Promise<void> => { 


              return new Promise<void>((resolve, reject) => {

      
                if( this.$socket === null )
                 {
                     resolve( );
                     return;
                 }   
                  
   


               let timeoutId : NodeJS.Timeout | null = null; 
               function closeCallback() : void
               {
                       clear();
                       resolve();

               } 

               const timeoutCallback = (  ): void =>
               {
                     clear();
                     resolve( );
               } 


               const  clear = () : void => 
               {
 
                    

                    if( timeoutId !== null  )
                    {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                    } 

                     this.$socket?.removeAllListeners();
                     this.$socket = null;
                    
               }   



               try {

                      if( this.$socket.isOpen === false )
                      {
                          clear();
                          resolve( );
                          return;
                      } 

                      this.$socket.removeAllListeners('drain'); 
 
                    
                      this.$socket.once('close', closeCallback);

                       this.$socket.close();
                       timeoutId = setTimeout( timeoutCallback , this.$closeTimeout );    
                   }catch(err)
                   {
                      clear();
                      resolve( );
                   } 
 
              });
         }); 

 }
 


 

 private _errCmd( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'cmd' , lineType : 'COM' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }

 private _errLine( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' , lineType : 'COM' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


private _errTO( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'timeout' , lineType : 'COM' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


private _errSTR( value : { title : string , detail ? : string  }  ) : MBError.CArg
 {
   return { type : 'cmd' , lineType : 'COM' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  };

 }

   
   





private $socket : SerialPort | null = null;


private $interFrameTimeout  : number = MB_DEFAULT_INTER_FRAME_TIMEOUT; 
private $rdTimeout  : number = MB_DEFAULT_RD_TIMEOUT;
private $wrTimeout  : number = MB_DEFAULT_WR_TIMEOUT;

private $queue : MBPQueue = new MBPQueue();
private $packet : MBPacket = new MBPacket();
private $port : string;
private $baud : number;  
private $closeQueue : MBPQueue = new MBPQueue();
private $closeState = { closed : false }
private $closeTimeout = MB_CLOSE_TIMEOUT;
private $closeQueueAtError = false;
private $destroyed = false;

}


