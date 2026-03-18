import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

let isSharing = false;

export const shareHeatmapImage = async (
  heatmapRef: any,
  options?: {
    title?: string;
    message?: string;
    debug?: boolean;
  }
) => {
  try {
    if (isSharing) return;

    isSharing = true;

    const {
      title = "My Study Heatmap 📊",
      message = "Check out my study consistency!",
      debug = false
    } = options || {};

    if (!heatmapRef?.current) {
      console.warn("❌ Heatmap ref not available");
      isSharing = false;
      return;
    }

    if (debug) console.log("📸 Capturing heatmap image...");

    const uri = await heatmapRef.current.capture({
      format: "png",
      quality: 1,
      result: "tmpfile"
    });

    if (!uri) {
      console.warn("❌ Failed to capture heatmap image");
      isSharing = false;
      return;
    }

    if (debug) console.log("📂 Image URI:", uri);

    const isAvailable = await Sharing.isAvailableAsync();

    if (!isAvailable) {
      console.warn("⚠️ Sharing not available on this device");

      if (Platform.OS === "web") {
        console.warn("Sharing does not work on web.");
      }

      isSharing = false;
      return;
    }

    await Sharing.shareAsync(uri, {
      dialogTitle: title,
      mimeType: "image/png",
      UTI: "public.png"
    });

    if (debug) console.log("✅ Heatmap shared successfully");

  } catch (error) {
    console.error("🔥 Heatmap share error:", error);
  } finally {
    isSharing = false;
  }
};
