import dgram from 'node:dgram';
import {  MBError } from "./MBErrors.js"
import { MBPQueue } from "./MBPQueue.js"
import {  MB_DEFAULT_CONNECT_TIMEOUT , MB_CLOSE_TIMEOUT , mbMinMaxTimeout } from "./MBClientInterface.js"


import net from 'node:net';



export interface MBNetInterface {

  open : ( closeState : { closed : boolean  } ) => Promise<void>;
  close:() => Promise<void>; 
  read : (  dataHandler : ( data : Buffer | null   ) => boolean , timeout : {timeout : number , interFrameTimeout : number } , closeState : { closed : boolean  } ) => Promise<void>;  
  write : ( data : Buffer  ,  timeout : number , closeState : { closed : boolean  } ) => Promise<void>;

  readonly closed: Promise<boolean>;

  addReadHandler( handler : ( data : Buffer | Error ) => void ) : void;
  deleteReadHandler(  ) : void;


}


export namespace MBNet {

   export type ConnectionType = 'TCP' | 'UDP';

}



/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/



export namespace MBNetUDP {

   export type CArg = {

       remoteIp : string
       remotePort : number,
       localIp ? : string
       localPort ? : number
       closeTimeout ? : number

      }
      

}


export class MBNetUDP implements  MBNetInterface {


  constructor(  value : MBNetUDP.CArg  )
  {

            this.$remotePort =   MBError.valueIChecker( value.remotePort , { min : 0 , max : 0xFFFF  } , "remotePort" , this._errSTR( {title : "Input parameter error" } ));
   


     if( typeof value.localPort == 'number'  )
     {

      this.$localPort =   MBError.valueIChecker( value.localPort , { min : 0 , max : 0xFFFF  } , "localPort" , this._errSTR( {title : "Input parameter error" }));


     }  
 


         if( net.isIPv4( value.remoteIp ) )  
         {
            if( typeof value.localIp == 'string'  )
            {
                if(  net.isIPv4( value.localIp ) == false )
                {
                         
                     throw this._err( {  title : "Input parameter error" , 
                        detail: `localIp not IpV4, localIp=${value.localIp}` }  ); 
                     
                } 
            }  


         } 
         else if(  net.isIPv6( value.remoteIp )  )  
         {
            if( typeof value.localIp == 'string'  )
            {
                if(  net.isIPv6( value.localIp ) == false )
                {
                     throw this._err( { title : "Input parameter error" , 
                        detail: `localIp not IpV6, localIp=${value.localIp}` }  ); 

                 
                } 
            }  

            this.$udpType = 'udp6';
         } 
         else {
 
                  throw this._err( { title : "Input parameter error" , 
                        detail: `remoteIp not Ip, remoteIp=${value.remoteIp}`}  ); 
        
         } 

         if( typeof value.closeTimeout == 'number'  )
         {
              this.$closeTimeout =  mbMinMaxTimeout(value.closeTimeout );            
         } 



      this.$remoteIp = value.remoteIp;
      this.$localIp  = value.localIp; 
      

      


  }

  addReadHandler( handler : ( data : Buffer | Error ) => void ) : void
  {
     this.$readHandler = handler;
  }

  deleteReadHandler(  ) : void
  {
    this.$readHandler = null; 
  }

  open( closeState : { closed : boolean  } ) : Promise<void>
  {
        
      return this._open( closeState  );     
 
  }

 async _open( closeState : { closed : boolean  } ) : Promise<void>
  {
       
    
          try {  

                 if( closeState.closed  )
                 {
                    throw this._err( { title : "Open error" , 
                        detail: "Socket closed"}  );
 
                 }


                 if(  this.$socket !== null )   
                 {



                         const closed = await this._closed;  


                     if( closeState.closed )
                     {
                         throw this._err( { title : "Open error" , 
                            detail: "Socket closed"}  );
 
                     }

                         if(  closed == false  )
                           return ; 
                    

                 }


                         this.$socket  = dgram.createSocket({ type : this.$udpType , reuseAddr : false , reusePort : false , ipv6Only : false  }); 
          

                         this.$socket.on( 'error' , ( error : Error  ) => { 
                            this._emitReadHandler( error );  
                         }); 

                         this.$socket.on( 'message' , ( data : Buffer ) => { 
                            this._emitReadHandler( data );  
                         });


                         this.$socket.on( 'close' , (  ) => { 
                             this._emitReadHandler( new Error( "UDP socket closed"  ) );
                             
                              this.$socket?.removeAllListeners();
                              this.$socket = null;
                             
                         }); 


                         this.$socket.unref();

                 await this._bind(closeState);

                 await this._connect(closeState);
                    
                   


         }catch( e )
         {
            await this._destroy(  );
            return Promise.reject(e);
         } 
    
  
       

  }


  close() : Promise<void> 
  {
     
     return  this._destroy(); 
  }

  read(  dataHandler : ( data : Buffer | null   ) => boolean , timeout : {timeout : number , interFrameTimeout : number } , closeState : { closed : boolean  } ) : Promise<void>
  {
  
     return this._read( dataHandler , timeout , closeState ); 
  }

  write( data : Buffer , timeout : number , closeState : { closed : boolean  } ) : Promise<void>
  {
        return this._write( data , timeout , closeState);   
  }


  get closed() : Promise<boolean>
  {
     return this._closed;
  }  


  private  _read( dataHandler : ( data : Buffer | null   ) => boolean , timeout : {timeout : number , interFrameTimeout : number } , closeState : { closed : boolean  } ) : Promise<void>
  {
      if( this.$socket === null)
      {

          return Promise.reject(  this._err( { title : "Read error" , 
                        detail: "Socket already closed"}  ));


      } 



      if( closeState.closed == true  )
      {
          return  Promise.reject(this._err( { title : "Read error" , 
                        detail: "Socket closed"} ));

      }


      return new Promise<void>((resolve, reject) => {
      

               let timeoutId : NodeJS.Timeout | null = null;  
               let interFrameTimeoutID : NodeJS.Timeout | null = null;

               const timeoutCallback = () : void =>
               {
                  clear();
                  reject( this._errTO( { title : "Read timeout" , 
                        detail: `Timeout = ${timeout.timeout}`}  ));
                 
               } 

               const interFrameTimeoutCallback = () : void =>
               {
                  clear();

                  

                  let rc = false;  

                   try {
                          rc = dataHandler( null );                          
                   } 
                   catch( e )
                   {
                       clear();
                       reject(e);
                       return;
                   }


                   if(  rc == true )
                   {
                      resolve();   
                   }
                   else {

                    reject( this._errTO( { title : "inter frame timeout" , 
                        detail: `Timeout = ${timeout.interFrameTimeout}`}  ));

                   }

               } 

               const closeCallback = () : void =>
               {
                    clear(); 

                    reject( this._err( { title : "Read error" , 
                        detail: "Socket closed"}  ));


               } 

               const  errorCallback = ( value : Error  ): void =>
               {
                       clear();

                    reject( this._err( { title : "Read error" , 
                        detail: MBError.message(value) }  ));
                      
               } 

               function dataCallback( data : Buffer  ) : void
               {

                  

                  if( data.length == 0 )
                   return; 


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


                   let rc = false;

                   try {
                          rc = dataHandler( data );                          
                   } 
                   catch( e )
                   {
                       clear();
                       reject( e );
                       return;
                   }


                   if(  rc == true )
                   {
                      interFrameTimeoutID =  setTimeout(interFrameTimeoutCallback , timeout.interFrameTimeout );   
                   }
                   else {
                            clear();
                            resolve();
                   }

               } 

               const clear = (  ): void =>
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

                  
                

                   this.$socket?.off('close', closeCallback );
                   this.$socket?.off('error', errorCallback );
                   this.$socket?.off('message', dataCallback );
                  

               } 
           

                

        
               this.$socket!.once('close', closeCallback );
               this.$socket!.once('error', errorCallback );
               this.$socket!.on('message', dataCallback );
               timeoutId =  setTimeout(timeoutCallback , timeout.timeout );

      });
    
  

  }


 private   _write( data : Buffer , timeout : number , closeState : { closed : boolean  } ): Promise<void>
 {

      if( (this.$socket === null)  )
      {

          return Promise.reject(  this._err( { title : "Write error" , 
                        detail: "Socket already closed"}  ));

      } 


        
      if( closeState.closed == true  )
      {
          return Promise.reject(this._err( { title : "Write error" , 
                        detail: "Socket closed"} ));

      }



      return new Promise<void>((resolve, reject) => {
      
                 let timeoutId : NodeJS.Timeout | null = null;     
                 let rejected = false; 

                 const timeoutCallback = () => 
                 {
                     
                    clear();
                    reject( this._errTO( { title : "Write timeout" , 
                        detail: `Timeout = ${timeout}`}  ));


                 } 


                const closeCallback = () : void =>
                {
                       
                        clear();
                        reject( this._err( { title : "Write error" , 
                        detail: "Socket was closed" }  ));



                } 

           


               const endCallback = ( error: Error | null, bytes: number  ) : void =>
               {
                    if( rejected )
                      return; 
                   
                    clear();

                   if(  error instanceof Error   )
                   {
                       reject( this._err( { title : "Write error" , 
                        detail: MBError.message(error) }  ));

                   	           
                   } 
                   else {
                           resolve();
                   }

               } 

             const clear = ( ) : void =>
              {

                    rejected = true;

                    if( timeoutId !== null  )
                    {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                    } 

                  this.$socket?.off('close', closeCallback );

               } 


        
             this.$socket!.once('close', closeCallback );
 
             
             try {

             this.$socket!.send( data ,  data.byteOffset , data.length , endCallback );
             
             }catch(  error  ) {

                       clear();
                       reject( this._err( { title : "Write error" , 
                        detail: MBError.message(error as Error) }  ));

                  return;    
             }

             timeoutId = setTimeout( timeoutCallback , timeout );                 

      });
     
  

 }


  private _connect(closeState : { closed : boolean  }) : Promise<void>
  {
      if( (this.$socket === null)  )
      {

          return Promise.reject( this._err( { title : "Connect error" , 
                        detail: "Socket already closed"}  ));


      } 

      if( closeState.closed  )
      {
          return Promise.reject( this._err( { title : "Connect error" , 
                        detail: "Socket closed"}  ));

      }  


      return new Promise<void>((resolve, reject) => {
      

               const errorCallback = ( value : Error ) : void =>
               {
                  clear();

                  reject( this._err( { title : "Connect error" , 
                        detail: MBError.message(value) }  ));

               }   


               function connectCallback(  ): void
               {          
                  clear();  
                  resolve();
               } 

               const closeCallback = () : void =>
               {
                       clear();
                  reject( this._err( { title : "Connect error" , 
                        detail: "Socket closed" }  ));

 
               } 



               const clear = (  ): void =>
               {
                
                  this.$socket?.off('close', closeCallback);
                  this.$socket?.off('error', errorCallback);
                  this.$socket?.off('connect', connectCallback); 

               } 
               
            
                  this.$socket!.once('close', closeCallback);
                  this.$socket!.once('error', errorCallback);
                  this.$socket!.once('connect', connectCallback); 
                       
                  try { 
                         this.$socket!.connect(this.$remotePort , this.$remoteIp );
                      }catch( error )
                      {
                          clear();
                          reject( this._err( { title : "Connect error" , 
                                detail: MBError.message(error as Error) }  ));

                      }   

      });

  }

  private _bind(closeState : { closed : boolean  }) : Promise<void>
  {

      if( (this.$socket === null)  )
      {
          return Promise.reject(  this._err( { title : "Bind error" , 
                        detail: "Socket already closed"}  ));
      }

      if( closeState.closed )
      {
          return Promise.reject(  this._err( { title : "Bind error" , 
                        detail: "Socket closed"}  ));

      }

      return new Promise<void>((resolve, reject) => {
      

               const errorCallback = ( value : Error ) : void =>
               {
                  clear();

                    reject( this._err( { title : "Bind error" , 
                        detail: MBError.message(value) }  ));

               }   

               const closeCallback = () : void =>
               {
                    clear();

                    reject( this._err( { title : "Bind error" , 
                        detail: "Socket closed" }  ));

               } 

               function bindCallback(  ): void
               {          
                  clear();  
                  resolve();
               } 

               const clear = (  ): void =>
               {
                
                  this.$socket?.off('close', closeCallback);
                  this.$socket?.off('error', errorCallback);
                  this.$socket?.off('listening', bindCallback); 
               } 
               
        
                  this.$socket!.once('close', closeCallback);
                  this.$socket!.once('error', errorCallback);
                  this.$socket!.once('listening', bindCallback); 



               try{ 
 
                     this.$socket!.bind( { port: this.$localPort , address :  this.$localIp , exclusive: false } ); 
                          

                 }catch(error)
                 {
                    clear();

                    reject( this._err( { title : "Bind error" , 
                        detail: MBError.message(error as Error) }  ));
                 }
             

      });

  }




 private get _closed() : Promise<boolean>
  {
     if( this.$socket === null )
        return Promise.resolve( true );

           return  this.$queue.addSync<boolean>( async () : Promise<boolean> => { 

                        if( this.$socket === null )
                            return true;
                    
                  return false;   
          });    
  }  





 private _destroy(  ) : Promise<void> 
 {
      return  this.$queue.addSync<void>( async () : Promise<void> => { 

          return new Promise<void>((resolve, reject) => {


                if( this.$socket === null )
                 {
                     resolve(  );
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
                      this.$socket.removeAllListeners('message'); 
                      this.$socket.removeAllListeners('connect'); 
                      this.$socket.removeAllListeners('listening');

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
 
 private _err( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' , lineType : 'UDP' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }

 private _errTO( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'timeout' , lineType : 'UDP' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }

 private _errSTR( value : { title : string , detail ? : string  }  ) : MBError.CArg
 {
   return { type : 'line' , lineType : 'UDP' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  };

 }


  

 private _emitReadHandler( data : Buffer | Error  )
 {
     if( this.$readHandler !== null )
     {
          try {
                 this.$readHandler( data );

                 if( data instanceof Error )
                 {
                    this.$readHandler = null;
                 }

              }catch(e) { this.$readHandler = null; }
     }  
        
 }

private $socket : dgram.Socket | null = null;
private $remoteIp : string;
private $remotePort : number;
private $localIp ? : string;
private $localPort ? : number;
private $udpType : dgram.SocketType = 'udp4'; 
private $readHandler : (( data : Buffer | Error ) => void) | null = null;
private $queue : MBPQueue = new MBPQueue();
private $closeTimeout = MB_CLOSE_TIMEOUT;

}


/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/



export namespace MBNetTCP {

   export type CArg = MBNetUDP.CArg & { 

       connectTimeout ? : number
       nagle ? : boolean
       keepAlIveinitialDelay ? : number   
      }
      

}


export class MBNetTCP implements  MBNetInterface {

  constructor(  value : MBNetTCP.CArg  )
  {

     this.$remotePort =   MBError.valueIChecker( value.remotePort , { min : 0 , max : 0xFFFF  } , "remotePort" , this._errSTR( {title : "Input parameter error"} ) );


     if( typeof value.localPort == 'number'  )
     {

      this.$localPort =   MBError.valueIChecker( value.localPort , { min : 0 , max : 0xFFFF  } , "localPort" , this._errSTR( {title : "Input parameter error"} ) );
   
     } 


         if( net.isIPv4( value.remoteIp ) )  
         {
            if( typeof value.localIp == 'string'  )
            {
                if(  net.isIPv4( value.localIp ) == false )
                {

                     throw this._err( { title : "Input parameter error" , 
                        detail: `localIp not IpV4, localIp=${value.localIp}`}  ); 

                } 
            }  


         } 
         else if(  net.isIPv6( value.remoteIp )  )  
         {
            if( typeof value.localIp == 'string'  )
            {
                if(  net.isIPv6( value.localIp ) == false )
                {

                     throw this._err( { title : "Input parameter error" , 
                        detail: `localIp not IpV6, localIp=${value.localIp}`}  ); 

                } 
            }  

           this.$tcpType = 6;
         } 
         else {
                     throw this._err( { title : "Input parameter error" , 
                        detail: `remoteIp not Ip, remoteIp=${value.remoteIp}`}  ); 

         } 

         
         if( typeof value.connectTimeout == 'number'  )
         {

                  this.$connectTimeout =  mbMinMaxTimeout(value.connectTimeout );

         }

         if( typeof value.closeTimeout == 'number'  )
         {
              this.$closeTimeout =  mbMinMaxTimeout(value.closeTimeout );            
         } 


         if( typeof value.nagle == 'boolean' )
         {
            this.$nagle = value.nagle;  
         } 


         if( typeof value.keepAlIveinitialDelay == 'number' )
         {
            this.$keepAlIveinitialDelay = MBError.valueIChecker( value.keepAlIveinitialDelay , { min : 0 , max : 0xFFFF_FFFF  } , "keepAlIveinitialDelay" , this._errSTR( {title : "Input parameter error"} ) );
         }   

        



      this.$remoteIp = value.remoteIp;  
      this.$localIp  = value.localIp; 
    


    


  }

  addReadHandler( handler : ( data : Buffer | Error ) => void ) : void
  {
  
     this.$readHandler = handler;    

     
  }

  deleteReadHandler(  ) : void
  {
      this.$readHandler = null;    

  }

 open( closeState : { closed : boolean  } ) : Promise<void>
  {
       
       return this._open(closeState);       

  }

async _open( closeState : { closed : boolean  } ) : Promise<void>
  {
    
          try {  


                    if( closeState.closed )
                    {
                       throw this._err( { title : "Open error" , 
                           detail: "Socket closed"}  );
 
                    }
  


                 if(  this.$socket !== null )   
                 {


                         const closed = await this._closed;  

                        if( closeState.closed )
                        {
                            throw this._err( { title : "Open error" , 
                               detail: "Socket closed"}  );
 
                        }

                         if(  closed == false  )
                           return; 
                    

                 }


  

                   this.$socket  = new net.Socket();
                   this.$socket.unref();
                    
                   if( this.$nagle )
                   { 
                     this.$socket.setNoDelay( false ); 
                   } 
                   else {
                            this.$socket.setNoDelay( true ); 
                   }

                   if( typeof this.$keepAlIveinitialDelay == 'number' )
                   {
                      this.$socket.setKeepAlive( true , this.$keepAlIveinitialDelay );
                   }

                  

                   this.$socket.on( 'error' , ( error : Error  ) => { 
                      this._emitReadHandler(error);  
                   }); 


                  this.$socket.on( 'data' , ( data : Buffer ) => {                         
                        this._emitReadHandler(data);
                  });
         

                  this.$socket.on( 'close' , (  ) => { 
                      this._emitReadHandler( new Error( "TCP closed "  ) );
                       this.$socket?.removeAllListeners();
                       this.$socket = null;
                  }); 


      
        

                 await this._connect(this.$connectTimeout , closeState );
                   
                 this.$socket.resume();   


         }catch( e )
         {
            await this._destroy(  );
            return Promise.reject(e);
         } 
    
  
       

  }


  close() : Promise<void> 
  {
     return this._destroy(); 
  }

  read(  dataHandler : ( data : Buffer | null   ) => boolean , timeout : {timeout : number , interFrameTimeout : number } , closeState : { closed : boolean  } ) : Promise<void>
  {          
       
        return this._read( dataHandler , timeout , closeState ); 
  }

  write( data : Buffer , timeout : number , closeState : { closed : boolean  } ) : Promise<void>
  {
      return  this._write( data , timeout , closeState );      
  }


  get closed() : Promise<boolean>
  {
     return this._closed;
  }  


  private _connect( timeout : number , closeState : { closed : boolean  }  ) : Promise<void>
  {

      if( (this.$socket === null) || ( closeState.closed == true ) )
      {
          return Promise.reject(  this._err( { title : "Connect error" , 
                        detail: "Socket already closed" }  ));
      } 

      if( closeState.closed  )  
      {
          return Promise.reject(  this._err( { title : "Connect error" , 
                        detail: "Socket closed" }  ));
      }

      return new Promise<void>((resolve, reject) => {
      
              let timeoutId : NodeJS.Timeout | null = null;  

               const timeoutCallback = () : void =>
               {
                  clear();

                 reject(  this._errTO( { title : "Connect timeout" , 
                        detail: `Timeout = ${timeout}` }  ));

               } 

               const errorCallback = ( value : Error ) : void =>
               {
                  clear();
 
                  reject(  this._err( { title : "Connect error" , 
                        detail: MBError.message(value) }  ));

               }   

               const closeCallback = (  ) : void =>
               {
                  clear();

                  reject(  this._err( { title : "Connect error" , 
                        detail: "Socket closed"}  ));

               }   


               function connectCallback(  ): void
               {          
                  clear();  
                  resolve();
               } 

               const clear = (  ): void =>
               {
                  if( timeoutId !== null  )
                   {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                   } 

                  
                  this.$socket?.off('connect', connectCallback);
                  this.$socket?.off('close', closeCallback); 
                  this.$socket?.off('error', errorCallback);             
               
               } 
               
            
               this.$socket!.once('close', closeCallback); 
               this.$socket!.once('error', errorCallback); 
               this.$socket!.once('connect', connectCallback); 

               try {

                         this.$socket!.connect({autoSelectFamily : false, 
                                               family : this.$tcpType , 
                                               host : this.$remoteIp,
                                               port : this.$remotePort,
                                               localAddress : this.$localIp,
                                               localPort : this.$localPort 
                                         });

                       timeoutId =  setTimeout(timeoutCallback , timeout );

                   }catch(  error  ) {
                       clear();      

                        reject(  this._err( { title : "Connect error" , 
                        detail: MBError.message(error as Error) }  ));

                   }

  
             

      });

  }

  private  _read(  dataHandler : ( data : Buffer | null   ) => boolean , timeout : {timeout : number , interFrameTimeout : number } , closeState : { closed : boolean  }  ) : Promise<void>
  {
       if( (this.$socket === null) )
       {
         return Promise.reject(  this._err( { title : "Read error" , 
                        detail: "Socket already closed"}  ));
       } 

        
       if( closeState.closed == true  )
       {
          return Promise.reject(this._err( { title : "Read error" , 
                        detail: "Socket closed"} ));

       }  


      return new Promise<void>((resolve, reject) => {
      

               let timeoutId : NodeJS.Timeout | null = null;  
               let interFrameTimeoutID : NodeJS.Timeout | null = null;

               const  timeoutCallback = () : void =>
               {
                  clear();
 
                  reject(  this._errTO( { title : "Read timeout" , 
                        detail: `Timeout = ${timeout.timeout}` }  ));

               } 

               const interFrameTimeoutCallback = () : void =>
               {
                  clear();


                  let rc = false;  

                   try {
                          rc = dataHandler( null );                          
                   } 
                   catch( e )
                   {
                       clear();
                       reject(e);
                       return;
                   }


                   if(  rc == true )
                   {
                      resolve();   
                   }
                   else {

                      reject(  this._errTO( { title : "Read inter frame timeout" , 
                        detail: `Timeout = ${timeout.interFrameTimeout}` }  ) );
                           
                   }

               } 


               const errorCallback = ( value : Error  ): void =>
               {
                        clear();

                        reject(  this._err( { title : "Read error" , 
                        detail: MBError.message(value)  }  ));

               } 

               const closeCallback = (  ) : void =>
               {
                  clear();

                   reject(  this._err( { title : "Read error" , 
                        detail: "Socket closed"  }  ));
                  
               }   


               function dataCallback( data : Buffer  ) : void
               {

                  if( data.length == 0 )
                    return; 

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


                   let rc = false;

                   try {
                          rc = dataHandler( data );                          
                   } 
                   catch( e )
                   {
                       clear();
                       reject(e);
                       return;
                   }


                   if(  rc == true )
                   {
                      interFrameTimeoutID =  setTimeout(interFrameTimeoutCallback , timeout.interFrameTimeout );   
                   }
                   else {
                            clear();
                            resolve();
                   }

               } 

               const clear = (  ): void =>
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

                  
                
            

                  this.$socket?.off('data', dataCallback);
                  this.$socket?.off('close' , closeCallback);
                  this.$socket?.off('error' , errorCallback);

               } 
           

                

               this.$socket!.once('error' , errorCallback);
               this.$socket!.once('close' , closeCallback);
            
               this.$socket!.on('data', dataCallback);


               timeoutId =  setTimeout(timeoutCallback , timeout.timeout );

      });

   
  }

  private async _write(  data : Buffer , timeout : number , closeState : { closed : boolean  } ) : Promise<void>
  {
      if( this.$socket === null )
      {
         return Promise.reject(  this._err( { title : "Write error" , 
                        detail: "Socket already closed"   }  ));
      } 



      if( closeState.closed == true  )
       {
          return Promise.reject(this._err( { title : "Write error" , 
                        detail: "Socket  closed"} ));

       }  
    


      return new Promise<void>((resolve, reject) => {
      

               let timeoutId : NodeJS.Timeout | null = null;  

               const timeoutCallback = () : void =>
               {
                  clear();
 
                  reject(  this._errTO( { title : "Write timeout" , 
                        detail: `Timeout = ${timeout}`  }  ));

               } 


               const errorCallback = ( value : Error  ): void =>
               {
                       clear();

                        reject(  this._err( { title : "Write error" , 
                        detail: MBError.message(value)  }  ));

                      
               } 

               const closeCallback = (  ) : void =>
               {
                  clear();

                   reject(  this._err( { title : "Write error" , 
                        detail: "Socket closed"  }  ));

               }   


               function drainCallback(   ) : void
               {
                      
                            clear();
                            resolve();

               } 

               const clear = (  ): void =>
               {
                  if( timeoutId !== null  )
                   {
                       clearTimeout(timeoutId);
                       timeoutId = null;
                   } 

                  
                this.$socket?.off('error' , errorCallback);
                this.$socket?.off('close' , closeCallback);
                this.$socket?.off('drain', drainCallback );
                  
               } 
           

                
                this.$socket!.once('error' , errorCallback);
                this.$socket!.once('close' , closeCallback);
                this.$socket!.once('drain', drainCallback );


               try {

                      if( this.$socket!.write(data) == true )
                      {
                         clear();
                         resolve();
                         return;
                      }

                      timeoutId =  setTimeout(timeoutCallback , timeout );

                   }catch(  error  ) {
                       clear();       
                        reject(  this._err( { title : "Write error" , 
                        detail: MBError.message(error as Error)  }  ));   
                   }

               

      });
   

  }



 private get _closed() : Promise<boolean>
  {
     if( this.$socket === null )
        return Promise.resolve( true );

           return  this.$queue.addSync<boolean>( async () : Promise<boolean> => { 

                        if( this.$socket === null )
                            return true;
                    
                  return false;   
          });    
  }  



 private _destroy(  ) : Promise<void> 
 {
      return  this.$queue.addSync<void>( async () : Promise<void> => { 

          return new Promise<void>((resolve, reject) => {
               let timeoutId : NodeJS.Timeout | null = null; 
 
               if( this.$socket === null ) {
                  resolve(  );
                  return;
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


              if( this.$socket.destroyed )
              {
                  clear();
                  resolve(  );
                  return;
              } 

               const timeoutCallback = (  ): void =>
               {
                     clear();
                     resolve(  );
               } 
               


               function closeCallback(  ): void
               {
                     clear();
                     resolve();
               } 



               this.$socket.removeAllListeners('data'); 
               this.$socket.removeAllListeners('drain');
               this.$socket.removeAllListeners('connect'); 

               this.$socket.on('close', closeCallback);


               try {  
                       this.$socket.destroy(  );
                       timeoutId = setTimeout( timeoutCallback , this.$closeTimeout );    
                   }catch(error)
                   {
                      clear();

                       resolve( );
                   } 


          }); 


      });

 }
 
 private _err( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'line' , lineType : 'TCP' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


private _errTO( value : { title : string , detail ? : string  }   ) : MBError
 {

        return new MBError( { type : 'timeout' , lineType : 'TCP' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  }  );

 }


private _errSTR( value : { title : string , detail ? : string  }  ) : MBError.CArg
 {
   return { type : 'line' , lineType : 'TCP' , title : value.title , 
                        detail: value.detail , className : this.constructor.name  };

 }




  



 private _emitReadHandler( data : Buffer | Error  )
 {
     if( this.$readHandler !== null )
     {
          try {
                 this.$readHandler( data );
                 if( data instanceof Error )
                 {
                    this.$readHandler = null;
                 }

              }catch(e) { this.$readHandler = null; }
     }  
        
 }


private $socket : net.Socket | null = null;
private $remoteIp : string;
private $remotePort : number;
private $localIp ? : string;
private $localPort ? : number;
private $tcpType = 4;
private $connectTimeout = MB_DEFAULT_CONNECT_TIMEOUT;
private $readHandler : (( data : Buffer | Error ) => void) | null = null;
private $queue : MBPQueue = new MBPQueue();
private $nagle : boolean = true;
private $keepAlIveinitialDelay ? : number;   
private $closeTimeout = MB_CLOSE_TIMEOUT;
}


/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/
/*********************************************************************************************************************/


export namespace MBNetFactory {

    export type CArg =  MBNetTCP.CArg 

}


export class MBNetFactory
{
    
   static create( type : MBNet.ConnectionType , value : MBNetFactory.CArg  ) : MBNetInterface
   {
       let _if : MBNetInterface; 

      
       if( type == 'TCP' )
       {
          _if = new MBNetTCP(value);
       }
       else if( type == 'UDP' )
       {
         _if = new MBNetUDP(value);
       }
       else {

        throw new MBError( { type : 'line' , lineType : '' , title : "Input parameter error" , 
                      detail : `type=${type} ` ,   className : this.constructor.name  }  );

       }

       return _if;
   }   

}
