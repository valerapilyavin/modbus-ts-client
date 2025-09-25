import { MBClientInterface , MBClient  } from "../../dist/MBClient.js"

import {  MBReadHoldingRegistersX03 , MBRaw  } from "../../dist/MBCmd.js"

import {BBPacker} from "byte-bit-packer"

const deviceID = 1;

const registerAddress1 = 2;
const registerQuantity1 = 2;

const registerAddress2 = 2;
const registerQuantity2 = 2;

const syncMode = false;

let _if : MBClientInterface;  




async function test()
{
   try 
   {
        _if =  MBClient.create(  { type : "Tcp" , remoteIp : "127.0.0.1", remotePort : 502  , localIp : "127.0.0.2" , localPort : 503 , syncMode : syncMode }  );

          

       const data1 : MBReadHoldingRegistersX03.Data = {
          address : registerAddress1,
          quantity : registerQuantity1
       }
 

        const wrPacker = new BBPacker( 4 , {littleEndian:false} ) ;

        wrPacker.writeU16(0,registerAddress2);
        wrPacker.writeU16(2,registerQuantity2);  


       const data2 : MBRaw.Data = {
          functionCode : 0x03,
          value : wrPacker
       }




 
       const req1 = _if.fetch<MBReadHoldingRegistersX03>( new  MBReadHoldingRegistersX03(deviceID,data1) );  

       const req2 = _if.fetch<MBRaw>( new  MBRaw(deviceID,data2) );  


        


       const res1 : MBReadHoldingRegistersX03  =  await req1;  

    
       let arr =  res1.value;
        
       console.log("itemsNumber = ",arr.length);
       
       for( let i = 0 ; i < arr.length ; i++ ) 
        {
           const valueStr =  `value[${i}] = 0x${arr[i].toString(16).padStart(4,'0')}`;  
           console.log(valueStr);  
        }            

       console.log("------------------"); 
    

       const res2 : MBRaw  =  await req2;  


       const rdPacker =  res2.bufferValue;
        
       console.log("itemsNumber = ",rdPacker.getNumber16(1));
       

       function print(index : number ,data : number) : boolean 
       {
          const valueStr =  `value[${index}] = 0x${data.toString(16).padStart(4,'0')}`; 
          console.log(valueStr);   
          return true;
       }  

       rdPacker.forAllUint16(  print , 1  ); 



   }
   finally {

        _if?.close();
   }


}

test();