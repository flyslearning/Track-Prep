// FocusScreen.tsx

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
StyleSheet,
Text,
View,
Pressable,
Alert,
StatusBar,
Dimensions,
AppState
} from "react-native";

import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import Animated,{
useSharedValue,
useAnimatedStyle,
withTiming,
withRepeat,
withSpring,
FadeIn,
FadeInDown,
interpolate
} from "react-native-reanimated";

import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";

const { width,height } = Dimensions.get("window");

export default function FocusScreen(){

const insets = useSafeAreaInsets();

const studyDuration = 25;
const totalTime = studyDuration*60;

const [timeLeft,setTimeLeft] = useState(totalTime);
const [isRunning,setIsRunning] = useState(false);
const [completed,setCompleted] = useState(false);
const [environment,setEnvironment] = useState<string|null>(null);
const [volume,setVolume] = useState(0.5);

const timerRef = useRef<NodeJS.Timeout|null>(null);
const startRef = useRef<string|null>(null);

const soundRef = useRef<Audio.Sound|null>(null);

const progress = useSharedValue(0);
const pulse = useSharedValue(1);
const float = useSharedValue(0);

const appState = useRef(AppState.currentState);

/* ------------------- RAIN ------------------- */

const rainDrops = Array.from({length:20}).map(()=>({
x:Math.random()*width,
delay:Math.random()*2000
}));

const RainDrop = ({x,delay}:{x:number,delay:number})=>{

const y = useSharedValue(-20);

useEffect(()=>{
y.value = withRepeat(
withTiming(height+20,{duration:2000+Math.random()*1000,delay}),
-1
);
},[]);

const style = useAnimatedStyle(()=>({
transform:[{translateY:y.value}],
left:x
}));

return <Animated.View style={[styles.rainDrop,style]}/>;

};

/* ------------------- SOUND ------------------- */

const sounds:any={
rain:require("../assets/sounds/rain.mp3"),
forest:require("../assets/sounds/forest.mp3"),
library:require("../assets/sounds/library.mp3"),
lofi:require("../assets/sounds/lofi.mp3")
};

const stopSound = async()=>{

try{

if(soundRef.current){

await soundRef.current.setVolumeAsync(0);
await soundRef.current.stopAsync();
await soundRef.current.unloadAsync();

soundRef.current=null;

}

}catch(e){}

setEnvironment(null);

};

const playSound = async(type:string)=>{

Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

if(environment===type){
await stopSound();
return;
}

await stopSound();

const { sound } = await Audio.Sound.createAsync(
sounds[type],
{ shouldPlay:true,isLooping:true,volume }
);

soundRef.current=sound;
setEnvironment(type);

};

/* volume control */

useEffect(()=>{
if(soundRef.current){
soundRef.current.setVolumeAsync(volume);
}
},[volume]);

/* ------------------- TIMER ------------------- */

const completeSession = useCallback(async()=>{

setIsRunning(false);
setCompleted(true);

await stopSound();

Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

},[]);

useEffect(()=>{

if(isRunning){

pulse.value = withRepeat(
withTiming(1.1,{duration:900}),
-1,
true
);

timerRef.current=setInterval(()=>{

setTimeLeft(prev=>{

if(prev<=1){

clearInterval(timerRef.current!);
completeSession();

return 0;

}

return prev-1;

});

},1000);

}else{

pulse.value = withSpring(1);

if(timerRef.current)
clearInterval(timerRef.current);

}

return()=>{
if(timerRef.current)
clearInterval(timerRef.current);
};

},[isRunning]);

/* progress */

useEffect(()=>{
progress.value = withTiming(
1-timeLeft/totalTime,
{duration:500}
);
},[timeLeft]);

/* floating animation */

useEffect(()=>{
float.value = withRepeat(
withTiming(1,{duration:4000}),
-1,
true
);
},[]);

/* ------------------- APP STATE ------------------- */

useEffect(()=>{

const sub = AppState.addEventListener("change",(next)=>{

if(appState.current==="active" && next==="background"){
stopSound();
}

appState.current=next;

});

return()=>sub.remove();

},[]);

/* ------------------- CONTROLS ------------------- */

const toggleTimer=()=>{

if(completed) return;

if(!isRunning){
if(!startRef.current)
startRef.current=new Date().toISOString();
}

setIsRunning(!isRunning);

};

const exitFocus = async()=>{

await stopSound();

if(timerRef.current)
clearInterval(timerRef.current);

router.replace("/(tabs)");

};

/* ------------------- ANIMATED STYLES ------------------- */

const pulseStyle = useAnimatedStyle(()=>({
transform:[{scale:pulse.value}]
}));

const progressStyle = useAnimatedStyle(()=>({
width:`${progress.value*100}%`
}));

const floatStyle = useAnimatedStyle(()=>({
transform:[
{translateY:interpolate(float.value,[0,1],[0,-10])}
]
}));

/* ------------------- UI VALUES ------------------- */

const minutes=Math.floor(timeLeft/60);
const seconds=timeLeft%60;

const focusProgress=(totalTime-timeLeft)/totalTime;

/* ------------------- UI ------------------- */

return(

<View style={styles.container}>

<StatusBar barStyle="dark-content"/>

{/* RAIN */}

{environment==="rain" &&
<View style={StyleSheet.absoluteFill} pointerEvents="none">
{rainDrops.map((r,i)=>(
<RainDrop key={i} x={r.x} delay={r.delay}/>
))}
</View>
}

<View style={[styles.header,{paddingTop:insets.top+10}]}>
<Pressable style={styles.quitBtn} onPress={exitFocus}>
<Ionicons name="close" size={20} color="#ef4444"/>
<Text style={styles.quitText}>QUIT</Text>
</Pressable>
</View>

{completed?

<Animated.View entering={FadeInDown.springify()} style={styles.completeBox}>

<Text style={{fontSize:90}}>🏆</Text>

<Text style={styles.completeTitle}>
Focus Complete
</Text>

<Text style={styles.completeSub}>
{studyDuration} minutes of deep work
</Text>

<Pressable style={styles.homeBtn} onPress={exitFocus}>
<Text style={styles.homeText}>Back Home</Text>
</Pressable>

</Animated.View>

:

<Animated.View entering={FadeIn} style={styles.content}>

<Animated.View style={[styles.card,floatStyle]}>

<Text style={styles.label}>FOCUS MODE</Text>

<Text style={styles.tree}>
{focusProgress<0.3?"🌱":
focusProgress<0.6?"🌿":
focusProgress<0.9?"🌳":"🌲"}
</Text>

<Animated.View style={[styles.timer,pulseStyle]}>
<Text style={styles.time}>
{String(minutes).padStart(2,"0")}:
{String(seconds).padStart(2,"0")}
</Text>
</Animated.View>

<View style={styles.progressBar}>
<Animated.View style={[styles.progressFill,progressStyle]}/>
</View>

<Pressable style={styles.playBtn} onPress={toggleTimer}>
<Ionicons name={isRunning?"pause":"play"} size={38} color="#fff"/>
</Pressable>

<Text style={styles.hint}>
{isRunning?"Stay focused":"Tap to start"}
</Text>

</Animated.View>

{/* AMBIENCE */}

<View style={styles.soundRow}>

{[
{id:"rain",icon:"🌧"},
{id:"forest",icon:"🌲"},
{id:"library",icon:"📚"},
{id:"lofi",icon:"🎧"}
].map(env=>(

<Pressable
key={env.id}
style={[
styles.soundBtn,
environment===env.id && styles.soundActive
]}
onPress={()=>playSound(env.id)}
>

<Text style={{fontSize:22}}>
{env.icon}
</Text>

</Pressable>

))}

</View>

{environment &&

<View style={styles.volumeBox}>

<Ionicons name="volume-low" size={16} color="#64748b"/>

<Slider
style={{flex:1}}
minimumValue={0}
maximumValue={1}
value={volume}
onValueChange={setVolume}
/>

<Ionicons name="volume-high" size={16} color="#64748b"/>

</View>

}

</Animated.View>

}

</View>

);

}

const styles = StyleSheet.create({

container:{flex:1,backgroundColor:"#f8fafc"},

rainDrop:{
position:"absolute",
width:2,
height:14,
backgroundColor:"#6366f1",
opacity:0.25,
borderRadius:1
},

header:{paddingHorizontal:20},

quitBtn:{
flexDirection:"row",
alignSelf:"flex-end",
backgroundColor:"#fff",
paddingHorizontal:16,
paddingVertical:8,
borderRadius:20,
borderWidth:1,
borderColor:"#fee2e2",
alignItems:"center",
gap:6
},

quitText:{color:"#ef4444",fontWeight:"700"},

content:{flex:1,alignItems:"center",justifyContent:"center"},

card:{
width:width*0.85,
backgroundColor:"#fff",
borderRadius:30,
padding:30,
alignItems:"center",
shadowColor:"#000",
shadowOpacity:0.08,
shadowRadius:12,
elevation:6
},

label:{
  color:"#6366f1",
  letterSpacing:3,
  marginBottom:10,
  fontWeight:"700"
},

tree:{fontSize:60},

timer:{marginVertical:10},

time:{fontSize:72,fontWeight:"900",color:"#1e293b"},

progressBar:{
width:"100%",
height:6,
backgroundColor:"#e2e8f0",
borderRadius:10,
overflow:"hidden",
marginVertical:20
},

progressFill:{
height:"100%",
backgroundColor:"#6366f1"
},

playBtn:{
width:84,
height:84,
borderRadius:42,
backgroundColor:"#6366f1",
alignItems:"center",
justifyContent:"center",
shadowColor:"#6366f1",
shadowOpacity:0.4,
shadowRadius:12
},

hint:{marginTop:10,color:"#64748b"},

soundRow:{
flexDirection:"row",
gap:16,
marginTop:30
},

soundBtn:{
width:56,
height:56,
borderRadius:18,
backgroundColor:"#fff",
alignItems:"center",
justifyContent:"center",
shadowColor:"#000",
shadowOpacity:0.08,
shadowRadius:6
},

soundActive:{backgroundColor:"#e0e7ff"},

volumeBox:{
flexDirection:"row",
alignItems:"center",
gap:10,
width:200,
marginTop:20
},

completeBox:{flex:1,alignItems:"center",justifyContent:"center"},

completeTitle:{fontSize:32,fontWeight:"900",color:"#1e293b"},

completeSub:{color:"#64748b",marginVertical:15},

homeBtn:{
backgroundColor:"#6366f1",
paddingHorizontal:32,
paddingVertical:14,
borderRadius:20
},

homeText:{color:"#fff",fontWeight:"700"}

});
