import {crc32} from "node:zlib";
import {rates,total,words,type Row} from "./dc08l";
import type {Locale} from "./access";
type Cell=string|number|null;
function table(data:Row[],locale:Locale){
 const t=words[locale];
 return [t.slice(1,11),...[...data,total(data,t[23])].map(r=>[r.name,r.expected,r.received,r.missing,r.late,...rates(r),r.approved,r.goal,r.queue])];
}
// Minimal ZIP with uncompressed UTF-8 XML members and no active content.
function zip(parts:Record<string,string>){
 const local:Buffer[]=[],central:Buffer[]=[];let offset=0;
 for(const [path,value] of Object.entries(parts)){
  const name=Buffer.from(path),data=Buffer.from(value),h=Buffer.alloc(30),c=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(33,12);
  h.writeUInt32LE(crc32(data),14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);h.copy(c,6,4);c.writeUInt32LE(offset,42);
  local.push(h,name,data);central.push(c,name);offset+=30+name.length+data.length;
 }
 const dir=Buffer.concat(central),end=Buffer.alloc(22);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(central.length/2,8);end.writeUInt16LE(central.length/2,10);
 end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,dir,end]);
}
function xml(s:string){return s.replace(/[^\u0020-\uD7FF\uE000-\uFFFD]/g," ").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")}
export function workbook(data:Row[],locale:Locale,title:string){
 const t=words[locale],ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main",rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
 const relations=(types:string[],paths:string[])=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+types.map((x,i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${x}" Target="${paths[i]}"/>`).join("")+'</Relationships>';
 const cells:Cell[][]=[[title],[t[24]],...table(data,locale),[],[t[22]],[t[20]]];
 const content=cells.map((line,i)=>'<row r="'+(i+1)+'">'+line.map((v,j)=>{
 const r=String.fromCharCode(65+j)+(i+1),style=i===0||i===2?1:(j===5||j===6)&&typeof v==="number"?2:0;
 return typeof v==="number"?`<c r="${r}" s="${style}"><v>${v}</v></c>`:`<c r="${r}" s="${style}" t="inlineStr"><is><t>${xml(v??"—")}</t></is></c>`;
 }).join("")+'</row>').join("");
 return zip({
 "[Content_Types].xml":`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
 "_rels/.rels":relations(["officeDocument"],["xl/workbook.xml"]),
 "xl/workbook.xml":`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="EDENLIFE" sheetId="1" r:id="rId1"/></sheets></workbook>`,
 "xl/_rels/workbook.xml.rels":relations(["worksheet","styles"],["worksheets/sheet1.xml","styles.xml"]),
 "xl/styles.xml":`<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF07366D"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
 "xl/worksheets/sheet1.xml":`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="10" width="17" customWidth="1"/></cols><sheetData>${content}</sheetData><autoFilter ref="A3:J${3+data.length}"/><mergeCells count="2"><mergeCell ref="A1:J1"/><mergeCell ref="A2:J2"/></mergeCells></worksheet>`
 });
}
function hex(s:string){return Buffer.from(s.replace(/[’‘]/g,"'").replace(/[—–]/g,"-").replace(/[^\x20-\xff]/g," "),"latin1").toString("hex")}
export function pdf(data:Row[],locale:Locale,title:string){
 const t=words[locale], [head,...body]=table(data,locale);
 const pages=Math.ceil(body.length/15);
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","",...["Helvetica","Helvetica-Bold"].map(f=>`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)];
 const kids:string[]=[];
 for(let i=0;i<pages;i++){
  let stream="";
  const rect=(y:number,h:number,color:string)=>{stream+=color+" rg 30 "+y+" 782 "+h+" re f\n"};
  const put=(x:number,y:number,s:string,size=9,bold=false,color="0.03 0.18 0.33")=>{stream+=`BT /F${bold?2:1} ${size} Tf ${color} rg ${x} ${y} Td <${hex(s)}> Tj ET\n`};
  rect(502,66,"0.02 0.17 0.34");put(43,542,"EDENLIFE INTERNATIONAL",15,true,"1 1 1");put(43,517,title.slice(0,110),11,true,"1 0.84 0.34");
  put(38,480,t[19],11,true);put(570,480,t[20],10,true);
  [head,...body.slice(i*15,i*15+15)].forEach((line,k)=>{
   const y=448-k*22,last=k>0&&i*15+k===body.length;
   rect(y,22,!k?"0.04 0.36 0.57":last?"0.76 0.92 0.92":k%2?"0.92 0.96 0.99":"0.98 0.99 1");
   line.forEach((v,j)=>{
    const s=v==null?"-":typeof v==="number"&&(j===5||j===6)?(100*v).toLocaleString(locale,{maximumFractionDigits:1,useGrouping:false})+"%":String(v);
    put(j?160+(j-1)*72:39,y+7,j?s:s.slice(0,23),k?9:8,!k||last,k?"0.03 0.18 0.33":"1 1 1");
   });
  });
  const cut=t[22].lastIndexOf(" ",105);
  put(38,89,t[22].slice(0,cut),9);put(38,76,t[22].slice(cut+1),9);
  put(38,42,t[24],10,true);put(750,42,(i+1)+" / "+pages);
  kids.push((objects.length+1)+" 0 R");
  objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objects.length+2} 0 R >>`,`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
 }
 objects[1]=`<< /Type /Pages /Count ${pages} /Kids [${kids.join(" ")}] >>`;
 let out="%PDF-1.4\n",index="xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n";
 objects.forEach((obj,i)=>{index+=String(out.length).padStart(10,"0")+" 00000 n \n";out+=(i+1)+" 0 obj\n"+obj+"\nendobj\n"});
 return Buffer.from(out+index+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${out.length}\n%%EOF\n`);
}
