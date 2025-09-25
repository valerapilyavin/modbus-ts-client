import { MbCmdInterface } from "./MBCmd.js"



export const MB_DEFAULT_INTER_FRAME_TIMEOUT : number = 100;  
export const MB_DEFAULT_MBAP_INTER_FRAME_TIMEOUT : number = 200;  


export const MB_DEFAULT_RD_TIMEOUT : number = 1000;
export const MB_DEFAULT_MBAP_RD_TIMEOUT : number = 1000;

export const MB_DEFAULT_WR_TIMEOUT : number = 3000;
export const MB_DEFAULT_MBAP_WR_TIMEOUT : number = 3000;

export const MB_DEFAULT_CONNECT_TIMEOUT : number = 5000;

export const MB_CLOSE_TIMEOUT : number = 1000;


const MB_MIN_TIMEOUT : number = 20;
const MB_MAX_TIMEOUT : number = 300000;

const MB_MIN_FRAME_TIMEOUT : number = 20;
const MB_MAX_FRAME_TIMEOUT : number = 300000;


export function mbMinMaxTimeout( value : number  ) : number
{
   value = Math.floor(value);

   if( value > MB_MAX_TIMEOUT )
   { 
     return  MB_MAX_TIMEOUT;
   }
   
   if( value < MB_MIN_TIMEOUT )
   {
      return MB_MIN_TIMEOUT;
   }

   return value;

}

export function mbMinMaxFrameTimeout( value : number  ) : number
{
   value = Math.floor(value);

   if( value > MB_MAX_FRAME_TIMEOUT )
   { 
     return  MB_MAX_FRAME_TIMEOUT;
   }
   
   if( value < MB_MIN_FRAME_TIMEOUT )
   {
      return MB_MIN_FRAME_TIMEOUT;
   }

   return value;

}



export interface MBClientInterface {

   
    fetch<T extends MbCmdInterface>( cmd : T ) : Promise<T>;

    fetch<T extends MbCmdInterface>( cmd : T ,  rdTimeout ? :  number ) : Promise<T>;


    fetch<T extends MbCmdInterface>( cmd : T ,  timeout ? : { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } ) : Promise<T>;


    /**
     *  Create a command execution query.
     *  Several queries can be created that will be executed sequentially or in parallel depending on the class type.
     *  @template T
     *  @param {T} cmd Class of a specific command   
     *  @param { { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number } [timeout] If this is a number then it is a rdTimeout
     *            @see import(./MBClients.js) For class specific timeouts
     *  @raturn {Promise<T>}
     *  @throws {MBError} 
     * 
    */ 
    fetch<T extends MbCmdInterface>( cmd : T ,  timeout ? : { rdTimeout ? : number , wrTimeout ? : number , interFrameTimeout ? : number } | number ) : Promise<T>;

    /**
     * Close all queue requests 
     * Call any time
     * Never reject
     * @param <boolean> sync - true wait for all requests to complete
    */
    close( sync ? : boolean  ) : Promise<void>;

    /**
     * Close all queue requests and answer reject to all queries 
     * Call any time
     * Never reject
     * @param <boolean> sync - true wait for all requests to complete
    */
    destroy( sync ? : boolean  ) : Promise<void>;

    /**
     * Never reject
    */ 
    readonly closed : Promise<boolean>;

	
}



