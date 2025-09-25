

export class MBPQueue {

 


 add<T>( sync : boolean ,  operation :  ( ) => Promise<T>  ) : Promise<T> 
 {


    if( sync == true )   
    { 

       return this.addSync(operation);   
    }


    return this.addASync(operation);
 }


addSync<T>(   operation :  ( ) => Promise<T>  ) : Promise<T> 
 {



      return new Promise<any>((resolve, reject) => {

            
      this.queue = this.queue
            .then( operation )
            .then(  resolve ,  reject )
            
       });
 }

 addASync<T>( operation :  ( ) => Promise<T>  ) : Promise<T> 
 {


    let promise : Promise<any>;


    
    this.queue = this.queue.then( () => { return promise; }  )
        .then( () => {  return {}; } , () => { return {}; } )

    try {
       promise =  operation();   
    }catch( err ) {
        promise = Promise.reject(err); 
    }

    return promise;
 }


private queue : Promise<any> = Promise.resolve();



}



