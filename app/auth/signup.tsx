import { View, TextInput, Button } from "react-native";
import { useState } from "react";
import { router } from "expo-router";

export default function Signup(){

  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");

  const signup = async()=>{

    await fetch("http://YOUR_SERVER_IP:3000/signup",{
      method:"POST",
      headers:{
        "Content-Type":"application/json"
      },
      body:JSON.stringify({
        email,
        password
      })
    });

    router.replace("/auth/login");

  };

  return(

    <View style={{padding:20}}>

      <TextInput
        placeholder="Email"
        style={{borderWidth:1,marginBottom:10}}
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        placeholder="Password"
        style={{borderWidth:1,marginBottom:20}}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Button
        title="Sign Up"
        onPress={signup}
      />

    </View>

  );

}