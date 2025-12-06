import { useState, useEffect, useCallback } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { IconButton } from "@/components/IconButton";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, ChakraColors } from "@/constants/theme";
import { storage, generateId } from "@/lib/storage";
import type { ClipboardItem } from "@/types";

const CLIP_TYPE_ICONS: Record<ClipboardItem["type"], keyof typeof Feather.glyphMap> = {
  text: "file-text",
  link: "link",
  code: "code",
};

const CLIP_TYPE_COLORS: Record<ClipboardItem["type"], string> = {
  text: ChakraColors.primary,
  link: ChakraColors.secondary,
  code: ChakraColors.accent,
};

function detectContentType(content: string): ClipboardItem["type"] {
  const urlRegex = /^(https?:\/\/|www\.)/i;
  const codeIndicators = [
    /^(const|let|var|function|class|import|export|if|for|while|return)\s/m,
    /[{}\[\]();]/,
    /^\s*[<>]/m,
    /=>/,
  ];

  if (urlRegex.test(content.trim())) {
    return "link";
  }

  const hasCodeIndicators = codeIndicators.some((regex) => regex.test(content));
  if (hasCodeIndicators && content.includes("\n")) {
    return "code";
  }

  return "text";
}

export default function ClipboardModal() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadClipboard = useCallback(async () => {
    setIsLoading(true);
    const items = await storage.clipboard.getAll();
    setClipboardItems(items);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadClipboard();
  }, [loadClipboard]);

  const handlePasteFromClipboard = async () => {
    try {
      const content = await Clipboard.getStringAsync();
      if (!content || content.trim() === "") {
        Alert.alert("Empty Clipboard", "There's nothing to save from your clipboard.");
        return;
      }

      const existingItem = clipboardItems.find((item) => item.content === content);
      if (existingItem) {
        Alert.alert("Already Saved", "This content is already in your clipboard history.");
        return;
      }

      const newItem: ClipboardItem = {
        id: generateId(),
        content: content,
        type: detectContentType(content),
        timestamp: new Date().toISOString(),
      };

      await storage.clipboard.add(newItem);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      loadClipboard();
    } catch (error) {
      Alert.alert("Error", "Failed to read clipboard.");
    }
  };

  const handleCopyItem = async (item: ClipboardItem) => {
    await Clipboard.setStringAsync(item.content);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    Alert.alert("Copied", "Content copied to clipboard.");
  };

  const handleDeleteItem = async (id: string) => {
    if (Platform.OS === "web") {
      await storage.clipboard.delete(id);
      loadClipboard();
    } else {
      Alert.alert("Delete Item", "Are you sure you want to delete this item?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await storage.clipboard.delete(id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            loadClipboard();
          },
        },
      ]);
    }
  };

  const handleClearAll = () => {
    if (clipboardItems.length === 0) return;

    if (Platform.OS === "web") {
      storage.clipboard.save([]).then(loadClipboard);
    } else {
      Alert.alert(
        "Clear All",
        "Are you sure you want to clear all clipboard history?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Clear All",
            style: "destructive",
            onPress: async () => {
              await storage.clipboard.save([]);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              loadClipboard();
            },
          },
        ]
      );
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const renderClipboardItem = (item: ClipboardItem) => {
    const typeColor = CLIP_TYPE_COLORS[item.type];
    const typeIcon = CLIP_TYPE_ICONS[item.type];
    const isCode = item.type === "code";

    return (
      <Pressable
        key={item.id}
        onPress={() => handleCopyItem(item)}
        style={({ pressed }) => [
          styles.clipItem,
          { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <View style={styles.clipHeader}>
          <View style={[styles.typeTag, { backgroundColor: typeColor + "20" }]}>
            <Feather name={typeIcon} size={12} color={typeColor} />
            <ThemedText type="caption" style={{ color: typeColor, marginLeft: 4 }}>
              {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
            </ThemedText>
          </View>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {formatTimestamp(item.timestamp)}
          </ThemedText>
        </View>

        <ThemedText
          type={isCode ? "small" : "body"}
          numberOfLines={isCode ? 6 : 3}
          style={[
            styles.clipContent,
            isCode && {
              fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
              fontSize: 13,
              backgroundColor: theme.backgroundSecondary,
              padding: Spacing.sm,
              borderRadius: BorderRadius.xs,
            },
          ]}
        >
          {item.content}
        </ThemedText>

        <View style={styles.clipActions}>
          <Pressable
            onPress={() => handleCopyItem(item)}
            style={[styles.actionButton, { backgroundColor: ChakraColors.primary + "15" }]}
          >
            <Feather name="copy" size={14} color={ChakraColors.primary} />
            <ThemedText type="caption" style={{ color: ChakraColors.primary, marginLeft: 4 }}>
              Copy
            </ThemedText>
          </Pressable>
          <IconButton
            name="trash-2"
            size={18}
            color={ChakraColors.error}
            onPress={() => handleDeleteItem(item.id)}
          />
        </View>
      </Pressable>
    );
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="h2">Clipboard History</ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: 4 }}>
              {clipboardItems.length} items saved
            </ThemedText>
          </View>
          <Pressable
            onPress={handleClearAll}
            style={[styles.clearButton, { opacity: clipboardItems.length === 0 ? 0.5 : 1 }]}
            disabled={clipboardItems.length === 0}
          >
            <Feather name="trash" size={16} color={ChakraColors.error} />
            <ThemedText type="small" style={{ color: ChakraColors.error, marginLeft: 4 }}>
              Clear
            </ThemedText>
          </Pressable>
        </View>

        <Pressable
          onPress={handlePasteFromClipboard}
          style={[styles.addButton, { borderColor: ChakraColors.primary }]}
        >
          <Feather name="clipboard" size={20} color={ChakraColors.primary} />
          <ThemedText type="body" style={{ color: ChakraColors.primary, marginLeft: Spacing.sm }}>
            Save from Clipboard
          </ThemedText>
        </Pressable>

        {isLoading ? (
          <View style={styles.emptyState}>
            <ThemedText type="body" style={{ color: theme.textSecondary }}>
              Loading...
            </ThemedText>
          </View>
        ) : clipboardItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="clipboard" size={48} color={theme.textSecondary} />
            <ThemedText
              type="body"
              style={{ color: theme.textSecondary, marginTop: Spacing.md, textAlign: "center" }}
            >
              No clipboard items yet.{"\n"}Tap "Save from Clipboard" to add content.
            </ThemedText>
          </View>
        ) : (
          <View style={styles.clipList}>
            {clipboardItems.map(renderClipboardItem)}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: Spacing.lg,
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.sm,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
  },
  clipList: {
    gap: Spacing.md,
  },
  clipItem: {
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
  },
  clipHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  typeTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  clipContent: {
    marginBottom: Spacing.md,
  },
  clipActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
});
