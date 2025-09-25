



export namespace MBError {
 
 export type LineType = 'UDP' | 'TCP' | 'COM' | ''

 /**
  *  cmd      - command parsing error
  *  line     - communication error
  *  timeout  - timeout error
  *  error    - the device responded with an error code
  */
 export type Type = 'cmd' | 'line' | 'timeout' | 'error';
 export type CArg = { type : MBError.Type , title : string , detail ? : string ,  className ? : string ,  FC ? : number , lineType ? : MBError.LineType , EC ? : number , DI ? : number  }
}

export class MBError extends Error {

     constructor( value : MBError.CArg )
     {
        super( value.title );
        this.type = value.type;
        
        if( typeof value.detail == 'string' )
        {
            this.detail =  value.detail;
        }   

 
        if( typeof value.className == 'string' )
        {
           this.className = value.className;
        } 

        if( typeof value.FC == 'number' )
        {
           if( value.FC >= 0 )
           {
               this.functionCode = value.FC.toString();   
           } 
        } 

        if( typeof value.EC == 'number' )
        {
           if(value.EC >= 0)
           {
               this.errorCode = value.EC.toString();
           }
        } 

        if( typeof value.DI == 'number' )
        {
           if(value.DI >= 0)
           {
               this.deviceID = value.DI.toString();
           }
        } 

        if( typeof value.lineType == 'string' )
        {
           this.lineType = value.lineType;
        }    

         


     }   


   
   static valueIChecker( value : number , valueRange : { min : number , max : number  } , valueName : string , errorMessage : MBError.CArg  ) : number
   {
       value = Math.floor(value);   

       if( value < valueRange.min )
       {

          throw new  MBError( { type : errorMessage.type , 
                                title : errorMessage.title , 
                                className : errorMessage.className,  
                                FC : errorMessage.FC,
                                detail : `${valueName} < ${valueRange.min} , ${valueName}=${value}`,
                                lineType : errorMessage.lineType,
                                DI : errorMessage.DI
                             } ); 
       }  

       if( value > valueRange.max )
       {

          throw new  MBError( { type : errorMessage.type , 
                                title : errorMessage.title , 
                                className : errorMessage.className,  
                                FC : errorMessage.FC,
                                detail : `${valueName} > ${valueRange.max} , ${valueName}=${value}`,
                                lineType : errorMessage.lineType,
                                DI : errorMessage.DI
                             } ); 
       }  


      return value; 
   }
  
   static message( error : Error ) : string
   {
      if( error instanceof Error  )
      {
         return error.message;
      }   

     return 'Unknown Error instance'  
   }

   
   add( errorMessage :  MBError.CArg  ) : void
   {


      if( this.lineType == '' )
      {
         if( typeof errorMessage.lineType == 'string'   )
         {
             this.lineType =  errorMessage.lineType;
         } 
      } 
       
      if( this.functionCode == '' )
      {
         if( typeof errorMessage.FC == 'number'   )
         {
             if( errorMessage.FC >= 0 )
             {
               this.functionCode =  errorMessage.FC.toString(); 
             }
         } 
      } 

      if( this.errorCode == '' )
      {
         if( typeof errorMessage.EC == 'number'   )
         {
             if( errorMessage.EC >= 0 )
             {
                this.errorCode =  errorMessage.EC.toString();
             }
         } 
      } 

      if( this.deviceID == '' )
      {
         if( typeof errorMessage.DI == 'number'   )
         {
             if( errorMessage.DI >= 0 )
             {
                this.deviceID =  errorMessage.DI.toString(); 
             }
         } 
      } 

      if( this.detail == '' )
      {
         if( typeof errorMessage.detail == 'string'   )
         {
             this.detail =  errorMessage.detail;
         } 
      } 




      if( this.className == '' )
      {
         if( typeof errorMessage.className == 'string'   )
         {
             this.className =  errorMessage.className;
         } 
      } 

   } 

  static add( error : Error , errorMessage : MBError.CArg ) : MBError
  {
      if( error instanceof MBError  )
      {
         error.add( errorMessage  );  
         return error; 
      } 
 
           return new  MBError( { type : errorMessage.type , 
                                title : errorMessage.title , 
                                className : errorMessage.className,  
                                FC : errorMessage.FC,
                                detail : MBError.message(error),
                                lineType: errorMessage.lineType,
                                DI : errorMessage.DI
                             } ); 
            
  }


 type : MBError.Type;
 lineType : MBError.LineType = '';
 functionCode : string = '';
 detail : string = '';
 className : string = '';

 /**
  * Device error code
  */
 errorCode : string = '';
 deviceID : string = '';

}

