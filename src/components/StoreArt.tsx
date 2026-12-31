import Image from "next/image";
import type {Code} from "@/lib/store";
import styles from "./StoreArt.module.css";
export default function StoreArt({code}:{code:Code}){
 return <div aria-hidden="true" className={styles.scene+" "+styles[code]}>
  <div className={styles.shape}><Image src="/logo-edenlife.png" alt="" width={1500} height={606}/></div>
 </div>
}
