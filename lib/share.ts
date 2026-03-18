import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";

export async function shareToWhatsApp(message:string){

await Share.share({
message
})

}