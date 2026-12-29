declare class QRCode {
 constructor(version:number,level:number);
 addData(data:string):void;
 make():void;
 getModuleCount():number;
 isDark(i:number,j:number):boolean;
}
export = QRCode;
