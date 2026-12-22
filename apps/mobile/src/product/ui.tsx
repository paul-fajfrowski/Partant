import { useLocalBack } from "./BackNavigation";
import React, { useState, useContext, useEffect, useRef, useId } from "react";
import {
  Image,
  AccessibilityInfo,
  type TextInputProps,
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
  useWindowDimensions,
} from "react-native";
import { SvgXml } from "react-native-svg";
import reference from "../reference/prototype.json";
import { tokens as t } from "./tokens";
export function Icon({
  name,
  size = 22,
  color = t.ink,
  filled = false,
}: {
  name: string;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  const body = (
    (name === "bell" ? '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>' : (reference.icons as Record<string, string>)[name]) ?? reference.icons.all
  )
    .replace(/var\(--sport-surface\)/g, "#fff")
    .replace(/currentColor/g, color);
  return (
    <SvgXml
      width={size}
      height={size}
      xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${filled ? color : "none"}" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`}
    />
  );
}
export function P({
  children,
  muted = false,
  small = false,
  bold = false,
  style,
  numberOfLines,
  accessibilityLiveRegion,
}: {
  children: React.ReactNode;
  numberOfLines?: number;
  accessibilityLiveRegion?: "none" | "polite" | "assertive";
  muted?: boolean;
  small?: boolean;
  bold?: boolean;
  style?: TextStyle | TextStyle[];
}) {
  return (
    <Text
      accessibilityLiveRegion={accessibilityLiveRegion}
      numberOfLines={numberOfLines}
      style={[
        s.text,
        muted && { color: t.muted },
        small && { fontSize: 13, lineHeight: 18.2 },
        bold && { fontFamily: t.bold },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function H1({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: TextStyle;
}) {
  return (
    <Text accessibilityRole="header" aria-level={1} style={[s.h1, style]}>
      {children}
    </Text>
  );
}
export function H2({
  children,
  style,
  heading = true,
}: {
  heading?: boolean;
  children: React.ReactNode;
  style?: TextStyle;
}) {
  return (
    <Text accessibilityRole={heading ? "header" : undefined} aria-level={heading ? 2 : undefined} style={[s.h2, style]}>
      {children}
    </Text>
  );
}
/** Android/web use a stable live region; iOS needs an explicit announcement. */
export function LiveMessage({ message, style }: { message: string; style?: TextStyle }) {
  useEffect(() => {
    if (message && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return <P accessibilityLiveRegion="polite" style={style}>{message}</P>;
}

/** Wrap desktop choices; keep the familiar horizontal rail on small screens. */
export function OptionsRail({ children, wrap = false, style }: {
  children: React.ReactNode; wrap?: boolean; style?: ViewStyle;
}) {
  return wrap
    ? <View style={[{ flexDirection: "row", flexWrap: "wrap", gap: 8 }, style]}>{children}</View>
    : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[{ gap: 8 }, style]}>{children}</ScrollView>;
}

export function Wordmark({
  coach = false,
  light = false,
}: {
  coach?: boolean;
  light?: boolean;
}) {
  return (
    <Text style={[s.wordmark, light && { color: "#fff" }]}>
      partant
      {coach && (
        <Text
          style={{
            fontFamily: t.font,
            fontSize: 12,
            letterSpacing: 0.3,
            color: "#bdbdbd",
          }}
        >
          {" "}
          coach
        </Text>
      )}
    </Text>
  );
}
export function Eyebrow({
  children,
  light = false,
  style,
}: {
  children: React.ReactNode;
  light?: boolean;
  style?: TextStyle;
}) {
  return (
    <Text style={[s.eyebrow, light && { color: "#bdbdbd" }, style]}>
      {children}
    </Text>
  );
}
export function Row({
  children,
  between = false,
  wrap = false,
  style,
}: {
  children: React.ReactNode;
  between?: boolean;
  wrap?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        s.row,
        between && { justifyContent: "space-between" },
        wrap && { flexWrap: "wrap" },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Section({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const { width } = useWindowDimensions();
  return (
    <View style={[{ padding: width <= 740 ? 22 : 24 }, style]}>{children}</View>
  );
}
export const SaveFeedbackContext = React.createContext({
  pending: 0,
  success: 0,
  failure: 0,
  live: false,
});
export function Button({
  children,
  onPress,
  light = false,
  white = false,
  disabled = false,
  icon,
  style,
  testID,
}: {
  children: React.ReactNode;
  onPress: () => void;
  light?: boolean;
  white?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: ViewStyle;
  testID?: string;
}) {
  const saving = useContext(SaveFeedbackContext);
  const snapshot = useRef<{ success: number; failure: number } | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [requested, setRequested] = useState(false);
  const saveButton =
    typeof children === "string" &&
    /^(Enregistrer|Soumettre|Activer un compte)/.test(children.trim());
  useEffect(() => {
    if (!snapshot.current) return;
    if (saving.failure !== snapshot.current.failure) {
      snapshot.current = null;
      setRequested(false);
      setConfirmed(false);
    } else if (
      saving.success > snapshot.current.success &&
      saving.pending === 0
    ) {
      snapshot.current = null;
      setRequested(false);
      setConfirmed(true);
    }
  }, [saving.success, saving.failure, saving.pending]);
  useEffect(() => {
    if (!confirmed) return;
    const timer = setTimeout(() => setConfirmed(false), 2200);
    return () => clearTimeout(timer);
  }, [confirmed]);
  const waiting = saveButton && requested && saving.pending > 0;
  const unavailable = disabled || (saveButton && saving.pending > 0);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={unavailable}
      accessibilityState={{ disabled: unavailable, busy: waiting }}
      onPress={() => {
        if (saveButton && saving.live) {
          snapshot.current = {
            success: saving.success,
            failure: saving.failure,
          };
          setRequested(true);
          setConfirmed(false);
        }
        onPress();
      }}
      style={({ pressed }) => [
        s.pill,
        light && { backgroundColor: t.fog },
        white && { backgroundColor: "#fff" },
        style,
        (unavailable || pressed) && {
          opacity: unavailable && !waiting ? 0.45 : 0.85,
        },
      ]}
    >
      <Text style={[s.buttonText, (light || white) && { color: t.ink }]}>
        {waiting ? "Enregistrement…" : confirmed ? "Enregistré" : children}
      </Text>
      {waiting && (
        <ActivityIndicator
          size="small"
          color={light || white ? t.ink : "#fff"}
        />
      )}
      {icon && !waiting && (
        <Icon name={icon} size={17} color={light || white ? t.ink : "#fff"} />
      )}
    </Pressable>
  );
}
export function TextButton({
  children,
  onPress,
  muted = false,
  disabled = false,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  muted?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{disabled}}
      onPress={onPress}
      style={[
        {
          minHeight: 44,
          minWidth: 44,
          justifyContent: "center",
          alignItems: "center",
        },
        disabled && {opacity:0.4},
        style,
      ]}
    >
      <Text
        style={{
          fontFamily: t.medium,
          fontSize: 14,
          textDecorationLine: "underline",
          color: muted ? t.muted : t.ink,
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}
export function IconButton({
  name,
  onPress,
  label,
  light = false,
  white = false,
  color = t.ink,
  filled = false,
  disabled = false,
}: {
  name: string;
  onPress: () => void;
  label: string;
  light?: boolean;
  white?: boolean;
  color?: string;
  filled?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={(e) => {
        e.stopPropagation();
        onPress();
      }}
      style={[
        s.iconButton,
        disabled && { opacity: 0.4 },
        light && { backgroundColor: t.fog },
        white && { backgroundColor: "#fff" },
      ]}
    >
      <Icon name={name} color={color} filled={filled} />
    </Pressable>
  );
}
export function Chip({
  children,
  onPress,
  active = false,
  dark = false,
  icon,
}: {
  children: React.ReactNode;
  onPress: () => void;
  active?: boolean;
  dark?: boolean;
  icon?: string;
}) {
  const color = dark ? (active ? t.ink : "#dedede") : active ? "#fff" : t.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      onPress={onPress}
      style={[
        s.chip,
        { maxWidth: "100%" },
        {
          backgroundColor: dark
            ? active
              ? "#fff"
              : "#303030"
            : active
              ? t.ink
              : t.fog,
        },
      ]}
    >
      {icon && <Icon name={icon} size={17} color={color} />}
      <Text style={{ fontFamily: t.medium, fontSize: 14, color, flexShrink: 1 }}>
        {children}
      </Text>
    </Pressable>
  );
}
export function Choice({
  title,
  description,
  active,
  onPress,
  price,
}: {
  title: string;
  description?: string;
  active: boolean;
  onPress: () => void;
  price?: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      aria-checked={active}
      onPress={onPress}
      style={[s.choice, active && { backgroundColor: t.ink }]}
    >
      <View style={[s.radio, { borderColor: active ? "#fff" : t.ink }]}>
        {active && (
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: "#fff",
            }}
          />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <P bold style={{ color: active ? "#fff" : t.ink }}>
          {title}
        </P>
        {description && (
          <P small style={{ color: active ? "#ccc" : t.muted, marginTop: 4 }}>
            {description}
          </P>
        )}
      </View>
      {price && (
        <P bold style={{ color: active ? "#fff" : t.ink }}>
          {price}
        </P>
      )}
    </Pressable>
  );
}
export function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  numeric = false,
  secure = false,
  error,
  focusRequest = 0,
  autoComplete,
  keyboardType,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numeric?: boolean;
  secure?: boolean;
  error?: string;
  focusRequest?: number;
  autoComplete?: TextInputProps["autoComplete"];
  keyboardType?: TextInputProps["keyboardType"];
}) {
  const input = useRef<TextInput>(null);
  const fieldId = useId();
  const emailField = label.toLowerCase().includes("mail");
  useEffect(() => {
    if (!focusRequest) return;
    input.current?.focus();
    if (Platform.OS === "web")
      (input.current as unknown as HTMLElement)?.scrollIntoView?.({
        block: "center",
        behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
  }, [focusRequest]);
  const [blurred, setBlurred] = React.useState(false);
  const expectsTime = placeholder?.toLowerCase() === "hh:mm";
  const invalidTime =
    expectsTime &&
    blurred &&
    !!value &&
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  return (
    <View style={{ gap: 8, marginBottom: 18 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        ref={input}
        aria-invalid={!!error || invalidTime}
        nativeID={fieldId}
        aria-describedby={error || invalidTime ? `${fieldId}-error` : undefined}
        accessibilityHint={error}
        accessibilityLabel={label}
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        onBlur={() => setBlurred(true)}
        multiline={multiline}
        secureTextEntry={secure}
        autoComplete={autoComplete ?? (emailField ? "email" : "off")}
        autoCorrect={!emailField && !secure}
        spellCheck={!emailField && !secure}
        keyboardType={keyboardType ?? (
          numeric
            ? "numeric"
            : label.toLowerCase().includes("mail")
              ? "email-address"
              : "default"
        )}
        autoCapitalize={
          label.toLowerCase().includes("mail") ? "none" : "sentences"
        }
        style={[
          s.input,
          (!!error || invalidTime) && { borderWidth: 2, borderColor: t.ink },
          multiline && { minHeight: 100, textAlignVertical: "top" },
        ]}
      />
      {!!error && (
        <Text
          nativeID={`${fieldId}-error`}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={s.label}
        >
          {error}
        </Text>
      )}
      {!error && invalidTime && (
        <Text nativeID={`${fieldId}-error`} accessibilityLiveRegion="polite" style={s.label}>
          Saisissez une heure entre 00:00 et 23:59, au format HH:mm.
        </Text>
      )}
    </View>
  );
}
export function Select({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: (string | [string, string])[];
  onChange: (s: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const opts = items.map((i) => (typeof i === "string" ? [i, i] : i));
  return (
    <>
      <View style={{ gap: 8, marginBottom: 18 }}>
        <Text style={s.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} : ${opts.find((o) => o[0] === value)?.[1] ?? value}`}
          onPress={() => setOpen(true)}
          style={s.select}
        >
          <P style={{ fontSize: 14, flex: 1 }}>
            {opts.find((o) => o[0] === value)?.[1] ?? value}
          </P>
          <Icon name="down" size={17} />
        </Pressable>
      </View>
      <Dialog title={label} open={open} onClose={() => setOpen(false)}>
        {opts.map(([key, text]) => (
          <Choice
            key={key}
            title={text}
            active={value === key}
            onPress={() => {
              onChange(key);
              setOpen(false);
            }}
          />
        ))}
      </Dialog>
    </>
  );
}
export function Photo({
  index,
  uri,
  height,
  style,
  children,
  label = "Portrait de coach",
}: {
  index: number | null;
  uri?: string;
  height?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
  label?: string;
}) {
  const [width, setWidth] = useState(0);
  const [actualHeight, setHeight] = useState(height ?? 0);
  const tileW = Math.max(width, 1.5 * actualHeight);
  const tileH = tileW / 1.5;
  return (
    <View
      accessible
      role={children ? "group" : "img"}
      accessibilityLabel={label}
      onLayout={(e) => {
        setWidth(e.nativeEvent.layout.width);
        setHeight(e.nativeEvent.layout.height);
      }}
      style={[{ height, overflow: "hidden", backgroundColor: "#ddd" }, style]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
      ) : index !== null && width > 0 ? (
        <Image
          source={require("../../assets/coaches.png")}
          accessibilityIgnoresInvertColors
          style={{
            position: "absolute",
            width: tileW * 2,
            height: tileH * 3,
            left: (width - tileW) / 2 - (index % 2) * tileW,
            top: -Math.floor(index / 2) * tileH,
          }}
        />
      ) : (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <Icon name="user" size={40} />
        </View>
      )}
      {children}
    </View>
  );
}
export function Pagebar({
  title,
  onBack,
  right,
  onHome,
  homeLabel = "Revenir à l’accueil",
  disabled = false,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
  onHome?: () => void;
  homeLabel?: string;
  disabled?: boolean;
}) {
  return (
    <View style={s.pagebar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retour"
        accessibilityHint="Revenir à l’étape précédente sans perdre votre saisie"
        disabled={disabled}
        onPress={onBack}
        style={[s.iconButton, { opacity: disabled ? 0.4 : 1 }]}
      >
        <Icon name="back" />
      </Pressable>
      <Text
        style={{
          flex: 1,
          flexShrink: 1,
          marginHorizontal: 10,
          fontFamily: t.bold,
          fontSize: 15,
          color: t.ink,
        }}
      >
        {title}
      </Text>
      <View
        style={{ flexDirection: "row", alignItems: "center", minWidth: 44 }}
      >
        {right}
        {onHome && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={homeLabel}
            disabled={disabled}
            onPress={onHome}
            style={[s.iconButton, { opacity: disabled ? 0.4 : 1 }]}
          >
            <Icon name="close" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function Note({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View style={[s.note, style]}>
      {typeof children === "string" ? (
        <P style={{ fontSize: 14, lineHeight: 21 }}>{children}</P>
      ) : (
        children
      )}
    </View>
  );
}
export function Setting({
  title,
  description,
  icon,
  onPress,
  right,
  compact = false,
}: {
  title: string;
  description?: string;
  icon?: string;
  onPress: () => void;
  right?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      style={[s.setting, compact && { minHeight: t.touch, paddingVertical: 6 }]}
    >
      <Row style={{ flex: 1 }}>
        {icon && <Icon name={icon} />}
        <View style={{ flex: 1 }}>
          <P bold small={compact}>{title}</P>
          {description && (
            <P small muted style={{ marginTop: 4 }}>
              {description}
            </P>
          )}
        </View>
      </Row>
      {right ?? <Icon name="chevron" />}
    </Pressable>
  );
}
export function Rule() {
  return (
    <View
      style={{ height: 1, backgroundColor: t.border, marginVertical: 24 }}
    />
  );
}
const DialogDepthContext = React.createContext(0);
export function Dialog({
  title,
  open,
  onClose,
  onBack,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  onBack?: () => void;
  children: React.ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const depth = useContext(DialogDepthContext);
  useLocalBack(open, onBack ?? onClose, 100 + depth);
  return (
    <DialogDepthContext.Provider value={depth + 1}>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={onBack ?? onClose}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#0008",
            justifyContent: width > 740 ? "center" : "flex-end",
            alignItems: "center",
            padding: 12,
          }}
        >
          <Pressable
            accessible={false}
            focusable={false}
            tabIndex={-1}
            importantForAccessibility="no-hide-descendants"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
          <View
            accessibilityViewIsModal
            style={{
              backgroundColor: "#fff",
              borderRadius: 24,
              width: "100%",
              maxWidth: width > 740 ? 410 : 480,
              maxHeight: height * 0.85,
              overflow: "hidden",
            }}
          >
            <Row
              between
              style={{
                paddingLeft: 24,
                paddingRight: 14,
                paddingTop: 12,
                paddingBottom: 4,
              }}
            >
              {onBack && (
                <IconButton
                  name="back"
                  label="Retour dans la fenêtre"
                  onPress={onBack}
                />
              )}
              <H2 style={{ flex: 1 }}>{title}</H2>
              <IconButton name="close" onPress={onClose} label="Fermer" />
            </Row>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 24, paddingTop: 12 }}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </DialogDepthContext.Provider>
  );
}
export const s = StyleSheet.create({
  text: { fontFamily: t.font, fontSize: 16, lineHeight: 24, color: t.ink },
  h1: {
    fontFamily: t.bold,
    fontSize: 28,
    lineHeight: 31.64,
    letterSpacing: -0.9,
    color: t.ink,
  },
  h2: {
    fontFamily: t.bold,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.4,
    color: t.ink,
  },
  wordmark: {
    fontFamily: t.bold,
    fontSize: 24,
    letterSpacing: -1.15,
    color: t.ink,
  },
  eyebrow: {
    fontFamily: t.medium,
    fontSize: 12,
    letterSpacing: 1.8,
    color: t.muted,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  pill: {
    minHeight: 50,
    borderRadius: 99,
    paddingVertical: 12,
    paddingHorizontal: 22,
    backgroundColor: t.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  buttonText: { fontFamily: t.medium, fontSize: 16, color: "#fff" },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
    borderRadius: 99,
    paddingVertical: 10,
    paddingHorizontal: 16,
    minHeight: 44,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  choice: {
    padding: 15,
    borderRadius: 12,
    backgroundColor: t.fog,
    marginBottom: 10,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontFamily: t.medium, fontSize: 14, color: t.ink },
  input: {
    backgroundColor: t.fog,
    borderRadius: 9,
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontFamily: t.font,
    fontSize: 16,
    color: t.ink,
  },
  select: {
    backgroundColor: t.fog,
    borderRadius: 9,
    minHeight: 50,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pagebar: {
    backgroundColor: "#fff",
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  note: { padding: 16, borderRadius: 14, backgroundColor: t.fog },
  setting: {
    minHeight: 64,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "#eee",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
});
