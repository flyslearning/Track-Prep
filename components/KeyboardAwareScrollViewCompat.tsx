import { Platform, ScrollView, ScrollViewProps } from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardAwareScrollViewProps,
} from "react-native-keyboard-controller";

// Props को मिलाना ताकि सभी ScrollView की प्रॉपर्टीज मिल सकें
type Props = KeyboardAwareScrollViewProps & ScrollViewProps;

export function KeyboardAwareScrollViewCompat({
  children,
  keyboardShouldPersistTaps = "handled",
  ...props
}: Props) {
  
  // 1. Web के लिए standard ScrollView
  if (Platform.OS === "web") {
    return (
      <ScrollView 
        keyboardShouldPersistTaps={keyboardShouldPersistTaps} 
        {...props}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      // Android के लिए स्मूथ ट्रांजिशन
      bottomOffset={Platform.OS === 'ios' ? 0 : 20} 
      // कीबोर्ड खुलने पर स्क्रॉलिंग इनेबल रखना
      disableScrollOnKeyboardHide={false}
      {...props}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}