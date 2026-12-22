import { PagingControls } from "./PagingControls";
import { LiveMessage, OptionsRail } from "./ui";
import { useProductRoutes } from "./useProductRoutes";
import {
  productRouteURL,
  routeViews,
  routeIsPrivate,
  ProductRoute,
} from "./productRoutes";
import { discoveryMatch, offerDisplayPrice } from "./discovery";
import { ClientStart } from "./ClientStart";
import { TeamSecurity } from "./TeamSecurity";
import { ConnectedTeamWorkspace } from "./ConnectedTeamWorkspace";
import { cancellationSummary } from "./experience";
import { BackNavigationProvider, useBackNavigation } from "./BackNavigation";
import { MobileAgendaAppointments } from "./MobileAgendaAppointments";
import {
  AvailabilityRangeList,
  AvailabilityRangeDetails,
} from "./AvailabilityRange";
import type { RangeSelection } from "./rangeDetailsModel";
import { approvedPractices } from "./verification";
import {
  DesktopShell,
  DESKTOP_BREAKPOINT,
  type DesktopNavItem,
} from "./web/DesktopShell";
import { DesktopSettings, DesktopSettingsLayout } from "./web/DesktopSettings";
import { DesktopEntry } from "./web/DesktopEntry";
import { DesktopAgenda } from "./web-agenda/DesktopAgenda";
import { TeamReviewWorkspace } from "./web/TeamReviewWorkspace";
import { SectorSearch } from "./SectorPicker";
import { usePushNotifications } from "./usePushNotifications";
import {
  rootScreens,
  mainScreen,
  fallbackScreen,
  canReturnTo,
} from "./navigation";
import { MessagesScreen, ConversationScreen } from "./MessagesScreen";
import { useMessageDrafts } from "./useMessageDrafts";
import * as Messaging from "./messaging";
import { NotificationsScreen } from "./NotificationsScreen";
import { notificationInboxNotices, notificationRows } from "./notifications";
import { assertHomeZone } from "./geoPolicy";
import { AddressPicker } from "./AddressPicker";
import { searchAddresses, distanceKm } from "../lib/geo";
import CoachMap from "../components/CoachMap";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppleSignInButton from "../components/AppleSignInButton";
import {
  readJourney,
  saveJourney,
  clearJourney,
  type AuthJourney,
} from "./authJourney";
import { signInSocial, socialProviders } from "../lib/auth";
import { placeTypes } from "./locations";
import { AgendaTools } from "./AgendaToolsScreen";
import { setupSteps, publicationStatus } from "./agendaTools";
import { BudgetSlider } from "./BudgetSlider";
import * as W from "./workflows";
import { PrivacyLinks, PrivacyScreen } from "./PrivacyScreen";
import { CompleteFlows, BookingExtras } from "./CompleteFlows";
import { CoachConfiguration } from "./CoachConfiguration";
import { exportFile } from "./deviceFiles";
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Crypto from "expo-crypto";
import reference from "../reference/prototype.json";
import { errorMessage, isEmailRateLimit } from "../lib/errors";
import { tokens as t } from "./tokens";
import {
  Account,
  addDays,
  Booking,
  cancel,
  changeSport,
  Coach,
  dayLabel,
  endTime,
  fold,
  goalsFor,
  initialPreferences,
  initialStore,
  configFor,
  coachAccountId,
  allCoaches,
  now,
  setDemoClock,
  quotePrice,
  offerFormats,
  formatsAt,
  offerAddress,
  coachLocations,
  locationLabel,
  locationDescription,
  matchesLocation,
  openGroup,
  switchAccount,
  instant,
  Offer,
  remaining,
  reserve,
  today,
} from "./model";
import { useMarketplace } from "./useMarketplace";
import {
  Button,
  Chip,
  Choice,
  Dialog,
  Eyebrow,
  Field,
  H1,
  H2,
  Icon,
  IconButton,
  Note,
  P,
  Pagebar,
  Photo,
  Row,
  Rule,
  Section,
  Select,
  Setting,
  TextButton,
  Wordmark,
  SaveFeedbackContext,
} from "./ui";
const navItems = [
  ["explore", "search", "Explorer"],
  ["favorites", "heart", "Favoris"],
  ["bookings", "calendar", "Séances"],
  ["account", "user", "Mon espace"],
];
const coachTabs = [
  ["agenda", "calendar", "Agenda"],
  ["clients", "user", "Clients"],
  ["activity", "wallet", "Activité"],
  ["settings", "filter", "Réglages"],
];
const sportItems = [
  ["Tout", "all"],
  ["Running", "run"],
  ["Pilates", "pilates"],
  ["Musculation", "strength"],
  ["Boxe", "boxing"],
  ["Yoga", "yoga"],
  ["Autres", "plus"],
];
const euro = (n: number) =>
  `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")} €`;
export default function ProductApp(props: { live?: boolean }) {
  return (
    <BackNavigationProvider>
      <ProductAppContent {...props} />
    </BackNavigationProvider>
  );
}
function ProductAppContent({ live = false }: { live?: boolean }) {
  const localBack = useBackNavigation();
  const market = useMarketplace(live);
  const { store, setStore } = market;
  const messageDrafts = useMessageDrafts(
    store,
    market.localScope,
    market.sendMessage,
  );
  const [sectorPosition, setSectorPosition] = useState<
    import("../lib/geo").Place | null
  >(null);
  useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    setSectorPosition(null);
    searchAddresses(store.preferences.city.split(" · ")[0], controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setSectorPosition(rows[0] ?? null);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [live, store.preferences.city]);
  const coaches = market.coaches.map((c) => {
    if (!live || !sectorPosition) return c;
    const points = Object.values(coachLocations(store, c))
      .filter((p) => p.type !== "Visio")
      .map((p) => ({
        coordinates: p.type === "Domicile" ? p.areaCenter : p.coordinates,
      }))
      .filter((p) => p.coordinates);
    return {
      ...c,
      dist: points.length
        ? Math.round(
            Math.min(
              ...points.map((p) => distanceKm(sectorPosition, p.coordinates!)),
            ) * 10,
          ) / 10
        : null,
    };
  });
  const { width } = useWindowDimensions();
  // A desktop browser is a workspace. Phone simulations keep their narrow viewport.
  const webWide = Platform.OS === "web" && width >= DESKTOP_BREAKPOINT;
  const pageWidth = Math.min(width, 740);
  const [webTeamSupport, setWebTeamSupport] = useState(false);
  const [screen, setScreen] = useState("welcome");
  usePushNotifications(
    market.profileReady ? store.account?.id : undefined,
    live,
    (target) => {
      go(target.event === "message" ? "messages" : "notifications");
      void market
        .refresh()
        .then((fresh) => {
          if (!fresh || fresh.account?.id !== store.account?.id) return;
          if (target.event === "message") {
            if (fresh.bookings.some((b) => b.id === target.bookingId)) {
              setSelectedBooking(target.bookingId);
              go("chat");
            }
          } else {
            const destination = notificationRows(fresh).find(
              (row) => row.notice.id === target.noticeId,
            )?.target;
            if (destination) {
              if (destination.booking) setSelectedBooking(destination.booking);
              if (destination.config) setConfig(destination.config);
              go(destination.screen, destination.focus ?? "");
            }
          }
        })
        .catch(() =>
          setNotice(
            "Actualisez vos notifications lorsque la connexion revient.",
          ),
        );
    },
    market.refresh,
  );

  const history = useRef<
    {
      screen: string;
      focus: string;
      config: string;
      coachTab: string;
      day: string;
      coachId: string;
      offerId: string;
      selectedBooking: string;
    }[]
  >([]);
  const [focus, setFocus] = useState("");
  const [attemptId, setAttemptId] = useState("");
  const [sessionKind, setSessionKind] = useState("Tous");
  const [providers, setProviders] = useState({ google: false, apple: false });
  useEffect(() => {
    if (live)
      socialProviders()
        .then(setProviders)
        .catch(() => {});
  }, [live]);
  useEffect(() => {
    if (!live || !market.profileReady || !market.session || store.account)
      return;
    let cancelled = false;
    AsyncStorage.getItem("partant-auth-intent")
      .catch(() => null)
      .then((raw) => {
        if (cancelled) return;
        if (raw) {
          try {
            const intent = JSON.parse(raw);
            setRole(intent.role === "coach" ? "coach" : "client");
            setName(intent.name || "");
          } catch {}
        }
        setScreen("completeAccount");
      });
    return () => {
      cancelled = true;
    };
  }, [live, market.profileReady, market.session?.user.id, store.account?.id]);
  const [mapCoach, setMapCoach] = useState("0");
  const scroll = useRef<ScrollView>(null);
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (market.leaving) {
      setModal("");
      setNotice("");
      history.current = [];
      setScreen("welcome");
    }
  }, [market.leaving]);
  const [busy, setBusy] = useState(false);
  const actionInFlight = useRef(false);
  const [emailFeedback, setEmailFeedback] = useState("");
  const [authFeedback, setAuthFeedback] = useState("");
  const [emailWait, setEmailWait] = useState(0);
  const [codeRecipient, setCodeRecipient] = useState("");
  const [showEmailCode, setShowEmailCode] = useState(false);
  const emailRetryAt = useRef(0);
  useEffect(() => {
    if (!emailWait) return;
    const timer = setInterval(() => {
      setEmailWait(
        Math.max(0, Math.ceil((emailRetryAt.current - Date.now()) / 1000)),
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [emailWait > 0]);
  function pauseEmailRequests() {
    emailRetryAt.current = Date.now() + 60000;
    setEmailWait(60);
  }

  const initial = useRef(false);
  const [role, setRole] = useState<"client" | "coach">("client");
  const [signup, setSignup] = useState(false);
  const [coachApplication, setCoachApplication] = useState("");
  const [emailAttempts, setEmailAttempts] = useState(0);
  const [addressAttempts, setAddressAttempts] = useState(0);
  const [email, setEmail] = useState(live ? "" : "alex@example.test");
  const [name, setName] = useState(live ? "" : "Alex");
  const [code, setCode] = useState("");
  const [step, setStep] = useState(0);
  const [day, setDay] = useState(today());
  const [dateExplicit, setDateExplicit] = useState(false);
  const [agendaToolsOpen, setAgendaToolsOpen] = useState(false);
  const [configDirty, setConfigDirty] = useState(false);
  const [selectedRange, setSelectedRange] = useState<RangeSelection | null>(
    null,
  );
  const [week, setWeek] = useState(0);
  const [period, setPeriod] = useState("all");
  const [hour, setHour] = useState("");
  const [sport, setSport] = useState("Tout");
  const [query, setQuery] = useState("");
  const [budget, setBudget] = useState(300);
  const [distance, setDistance] = useState(10);
  const [format, setFormat] = useState("Tous");
  const [sort, setSort] = useState("recommended");
  const [map, setMap] = useState(false);
  const [comparison, setComparison] = useState<string[]>([]);
  const [coachId, setCoachId] = useState("0");
  const [offerId, setOfferId] = useState("");
  const [draft, setDraft] = useState<Booking | null>(null);
  const [editBookingOffer, setEditBookingOffer] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState("");
  const [bookingTab, setBookingTab] = useState("upcoming");
  const [pendingCheckout, setPendingCheckout] = useState(false);
  const [sectorQuery, setSectorQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [sectorLimit, setSectorLimit] = useState(15);
  const [coachTab, setCoachTab] = useState("agenda");
  const [agendaOfferId, setAgendaOfferId] = useState("");
  const configSave = useRef<(() => void) | null>(null);
  const [config, setConfig] = useState("profile");
  const [configName, setConfigName] = useState("Thomas Martin");
  const [configBio, setConfigBio] = useState(reference.coaches[0].bio);
  const [offerName, setOfferName] = useState("");
  const [offerPrice, setOfferPrice] = useState("50");
  const [offerDuration, setOfferDuration] = useState("60");
  const [offerKind, setOfferKind] = useState("Individuel");
  const [offerCapacity, setOfferCapacity] = useState("6");
  const [paymentMethod, setPaymentMethod] = useState("Apple Pay");
  const [paymentResult, setPaymentResult] = useState("");
  const [groupOffer, setGroupOffer] = useState("");
  const [groupDay, setGroupDay] = useState(addDays(today(), 1));
  const [groupTime, setGroupTime] = useState("");
  const [groupFormat, setGroupFormat] = useState("");
  const [changeTarget, setChangeTarget] = useState<{
    day: string;
    time: string;
  } | null>(null);
  const [groupAddress, setGroupAddress] = useState(
    reference.coaches[0].address,
  );
  const pref = store.preferences;
  const coach = coaches.find((c) => c.id === coachId);
  const offers = store.offers.filter((o) => o.coach === coach?.id && o.active);
  const offer = offers.find((o) => o.id === offerId) ?? offers[0];
  const booked = store.bookings.find(
    (b) => b.id === selectedBooking && W.canRead(store, b),
  );
  const activeCoach = coachAccountId(store);
  const notifications = notificationInboxNotices(store);
  const unread = notifications.filter(
    (n) =>
      !n.read &&
      (store.account?.role !== "coach" ||
        configFor(store, activeCoach ?? "0").notifications[
          n.category === "booking"
            ? "booking"
            : n.category === "reminder"
              ? "reminder"
              : "changes"
        ]),
  ).length;
  const conversations = Messaging.conversations(store);
  const unreadMessages = conversations.reduce((n, c) => n + c.unread, 0);
  const activeConversation = booked
    ? conversations.find((c) => c.bookings.some((b) => b.id === booked.id))
    : undefined;
  const [notificationChapter, setNotificationChapter] = useState<string | null>(
    null,
  );
  const [notificationLimits, setNotificationLimits] = useState<
    Record<string, number>
  >({});
  const [notificationActionsOnly, setNotificationActionsOnly] = useState(false);
  const notificationOffset = useRef(0);
  const notificationRestore = useRef<number | null>(null);
  const [messageList, setMessageList] = useState({ query: "", page: 0 });
  useEffect(() => setMessageList({ query: "", page: 0 }), [store.account?.id, live]);
  const lastIdentity = useRef(store.account?.id);
  useEffect(() => {
    if (lastIdentity.current !== store.account?.id) {
      history.current = [];
      resetFilters();
      setNotificationChapter(null);
      setNotificationLimits({});
      setNotificationActionsOnly(false);
      notificationOffset.current = 0;
      notificationRestore.current = null;
      setSelectedRange(null);
      lastIdentity.current = store.account?.id;
    }
  }, [store.account?.id]);
  useEffect(() => {
    if (!live || !store.account || Platform.OS !== "web") return;
    const result = new URL(window.location.href).searchParams.get("calendar");
    if (result) {
      setScreen("config");
      setConfig("calendars");
      setNotice(
        result === "connected"
          ? "Google est associé. Choisissez maintenant vos agendas."
          : result === "cancelled"
            ? "Connexion à Google annulée."
            : "La connexion à Google n’a pas abouti. Réessayez.",
      );
      window.history.replaceState({}, "", "/?data=connected");
    }
  }, [live, store.account?.id]);
  const routedAccount = useRef<string | null>(null);
  const newRegistration = useRef(false);
  const pendingJourney = useRef<AuthJourney | null>(null);
  useEffect(() => {
    if (!store.account) {
      routedAccount.current = null;
      return;
    }
    if (
      !market.ready ||
      (live && !market.profileReady) ||
      routedAccount.current === store.account.id
    )
      return;
    setCodeRecipient("");
    initial.current = true;
    if (!live) {
      routedAccount.current = store.account.id;
      if (["welcome", "completeAccount", "login"].includes(screen))
        setScreen(store.account.role === "coach" ? "coach" : "explore");
      return;
    }
    const account = store.account;
    let cancelled = false;
    (async () => {
      const journey =
        pendingJourney.current ?? (await readJourney().catch(() => null));
      if (cancelled) return;
      routedAccount.current = account.id;
      pendingJourney.current = null;
      // Storage housekeeping is independent of navigation, especially on iPhone.
      void clearJourney().catch(() => {});
      void AsyncStorage.removeItem("partant-auth-intent").catch(() => {});
      history.current = [];
      setModal("");
      setRole(account.role);
      if (account.role === "coach") {
        if (newRegistration.current) {
          setConfig("documents");
          setScreen("config");
        } else setScreen("coach");
        newRegistration.current = false;
        return;
      }
      if (journey) {
        setCoachId(journey.coachId);
        setOfferId(journey.offerId);
        setDay(journey.day);
        setFocus(journey.focus);
        if (journey.booking) setSelectedBooking(journey.booking);
        if (journey.draft)
          setDraft({
            ...journey.draft,
            clientId: account.id,
            clientName: account.name,
          });
        if (journey.favorite)
          setStore((s) => ({
            ...s,
            favorites: [...new Set([...s.favorites, journey.favorite!])],
          }));
        setScreen(journey.screen);
      } else setScreen(newRegistration.current ? "onboarding" : "explore");
      newRegistration.current = false;
    })().catch(() => {
      if (!cancelled) setScreen(account.role === "coach" ? "coach" : "explore");
    });
    return () => {
      cancelled = true;
    };
  }, [market.ready, market.profileReady, store.account?.id]);
  useEffect(() => {
    if (market.error) {
      setNotice(market.error);
      market.setError("");
    }
  }, [market.error]);
  useEffect(() => {
    if (notice && (!live || market.pending === 0)) {
      const timer = setTimeout(() => setNotice(""), 4000);
      return () => clearTimeout(timer);
    }
  }, [notice, market.pending, live]);
  function restoreNotificationScroll() {
    const target = notificationRestore.current;
    if (target === null) return;
    scroll.current?.scrollTo({ y: target, animated: false });
    requestAnimationFrame(() => {
      if (notificationRestore.current === target)
        notificationRestore.current = null;
    });
  }
  useLayoutEffect(() => {
    if (screen !== "notifications") {
      notificationRestore.current = null;
      scroll.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    notificationRestore.current = notificationOffset.current;
    const frame = requestAnimationFrame(restoreNotificationScroll);
    return () => cancelAnimationFrame(frame);
  }, [screen, step, config]);
  useEffect(() => {
    setDemoClock(live ? 0 : (store.clockHours ?? 0));
    if (!live && market.ready) setStore((s) => W.maintain(s));
  }, [screen, store.clockHours, market.ready]);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (
        localBack?.has() ||
        modal ||
        history.current.length ||
        !rootScreens.includes(screen)
      ) {
        back();
        return true;
      }
      return false;
    });
    return () => listener.remove();
  });
  function requestAuth(destination: string, extra: Partial<AuthJourney> = {}) {
    const journey: AuthJourney = {
      screen: destination,
      focus: "",
      coachId,
      offerId,
      day,
      expires: Date.now() + 30 * 60 * 1000,
      ...extra,
    };
    pendingJourney.current = journey;
    if (live)
      void saveJourney(journey).catch(() =>
        setNotice(
          "La reprise sera disponible tant que l’application reste ouverte.",
        ),
      );
    setRole("client");
    setSignup(false);
    go("login");
  }
  function go(next: string, target = "") {
    if (
      next === "welcome" ||
      (next === "explore" && ["login", "code"].includes(screen))
    ) {
      pendingJourney.current = null;
      newRegistration.current = false;
      if (live) void clearJourney();
    }
    if (
      live &&
      !store.account &&
      [
        "notifications",
        "messages",
        "account-native",
        "alerts-native",
        "new-alert",
        "support-native",
        "report-native",
        "privacy-request",
        "delete-account-native",
        "conversation",
      ].includes(next)
    ) {
      requestAuth(next, { focus: target });
      return;
    }
    if (
      live &&
      store.account?.role === "coach" &&
      ["explore", "favorites", "bookings", "account"].includes(next)
    ) {
      setScreen("coach");
      return;
    }

    if (next === "groups-saved") {
      while (
        history.current.length &&
        !(
          history.current.at(-1)?.screen === "config" &&
          history.current.at(-1)?.config === "groups"
        )
      )
        history.current.pop();
      history.current.pop();
      setConfig("groups");
      setScreen("config");
      setFocus("");
      setModal("");
      return;
    }
    if (next === "config-native") {
      setConfig(target);
      next = "config";
    }
    const isRoot = rootScreens.includes(next);
    if (isRoot || next === "confirmation") history.current = [];
    // A confirmed session must never lead back into its checkout.
    if (screen === "confirmation" && !isRoot) {
      history.current = [];
      history.current.push({
        screen:
          mainScreen(store.account?.role) === "coach" ? "coach" : "bookings",
        focus: "",
        config,
        coachTab: "agenda",
        day,
        coachId,
        offerId,
        selectedBooking,
      });
    } else if (
      !isRoot &&
      next !== "confirmation" &&
      (next !== screen || target !== focus)
    )
      history.current.push({
        screen,
        focus,
        config,
        coachTab,
        day,
        coachId,
        offerId,
        selectedBooking,
      });
    setFocus(target);
    setScreen(next);
    setModal("");
  }
  function leaveToMain() {
    if (busy || (live && market.pending > 0)) return;
    if (
      live &&
      screen === "completeAccount" &&
      market.session &&
      !store.account
    ) {
      setModal("leave-registration");
      return;
    }
    pendingJourney.current = null;
    newRegistration.current = false;
    setPendingCheckout(false);
    if (live) void clearJourney();
    setStep(0);
    go(mainScreen(store.account?.role));
    setCoachTab("agenda");
  }
  function back() {
    if (busy || (live && market.pending > 0)) return;
    if (localBack?.consume()) return;
    if (modal) {
      setModal("");
      return;
    }
    if (screen === "completeAccount") {
      leaveToMain();
      return;
    }
    if (screen === "confirmation") {
      go(store.account?.role === "coach" ? "coach" : "bookings");
      setCoachTab("agenda");
      return;
    }
    // Editing the e-mail address is still part of the same booking journey.
    if (screen === "login") {
      pendingJourney.current = null;
      if (live) void clearJourney();
    }
    if (screen === "onboarding" && step > 0) {
      setStep(step - 1);
      return;
    }
    let previous = history.current.pop();
    while (
      previous &&
      (!canReturnTo(previous.screen, store.account?.role, live) ||
        (previous.screen === screen &&
          previous.focus === focus &&
          previous.config === config))
    ) {
      previous = history.current.pop();
    }
    const destination =
      previous?.screen ?? fallbackScreen(screen, store.account?.role);
    if (
      browserBack(screen, {
        view: destination,
        ...(destination === "config" ? { section: previous?.config } : {}),
        ...(destination === "coach"
          ? { tab: previous?.coachTab ?? "agenda" }
          : {}),
        ...(destination === "profile"
          ? { coach: previous?.coachId, offer: previous?.offerId }
          : {}),
        ...(destination === "bookingDetail"
          ? { booking: previous?.selectedBooking }
          : {}),
      })
    )
      return;
    setScreen(destination);
    if (!previous && destination === "coach") setCoachTab("agenda");
    if (screen === "code") setCode("");
    setAuthFeedback("");
    if (previous) {
      setConfig(previous.config);
      setCoachTab(previous.coachTab);
      setDay(previous.day);
      setCoachId(previous.coachId);
      setOfferId(previous.offerId);
      setSelectedBooking(previous.selectedBooking);
    }
    setFocus(previous?.focus ?? "");
    setModal("");
  }
  async function run(fn: () => Promise<void> | void) {
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    setBusy(true);
    setAuthFeedback("");
    try {
      await fn();
    } catch (e) {
      if (
        screen === "login" ||
        screen === "code" ||
        screen === "completeAccount"
      )
        setAuthFeedback(errorMessage(e));
      else setNotice(errorMessage(e));
    } finally {
      actionInFlight.current = false;
      setBusy(false);
    }
  }
  function preference(p: Partial<typeof pref>) {
    setStore((s) => ({ ...s, preferences: { ...s.preferences, ...p } }));
  }
  function favorite(id: string) {
    if (live && !store.account) {
      requestAuth("favorites", { favorite: id });
      return;
    }

    setStore((s) => ({
      ...s,
      favorites: s.favorites.includes(id)
        ? s.favorites.filter((x) => x !== id)
        : [...s.favorites, id],
    }));
  }
  function unrestrictedMatch(c: Coach) {
    return discoveryMatch(store, c, {
      sport: "Tout",
      query: "",
      kind: "Tous",
      format: "Tous",
      budget: 300,
      day: today(),
      flexible: true,
      hour: "",
      evening: false,
    });
  }
  function reopenCoach(c: Coach) {
    resetFilters();
    const next = unrestrictedMatch(c);
    setCoachId(c.id);
    setOfferId(next?.offer.id ?? "");
    setDay(next?.day ?? today());
    go("profile");
  }
  function openProfile(c: Coach) {
    setCoachId(c.id);
    const match = discoveries.get(c.id);
    setOfferId(
      match?.offer.id ??
        store.offers.find((o) => o.coach === c.id && o.active)?.id ??
        "",
    );
    if (match) setDay(match.day);
    go("profile");
  }
  function locationAt(c: Coach, o: Offer, day: string, time: string) {
    if (format === "Tous") return true;
    const g = store.groups?.find(
      (g) =>
        g.offer.id === o.id && g.day === day && g.time === time && !g.cancelled,
    );
    return (g?.format ? [g.format] : formatsAt(store, c, o, day, time)).some(
      (f) => f === format || coachLocations(store, c)[f]?.type === format,
    );
  }
  const discoveryFilter = {
    sport,
    query,
    kind: sessionKind,
    format,
    budget,
    day,
    flexible: !dateExplicit,
    hour,
    evening: period === "evening",
  };
  const discoveries = useMemo(
    () =>
      new Map(
        coaches.map((c) => [c.id, discoveryMatch(store, c, discoveryFilter)]),
      ),
    [
      store,
      sport,
      query,
      sessionKind,
      format,
      budget,
      day,
      dateExplicit,
      hour,
      period,
    ],
  );
  function primary(c: Coach) {
    return discoveries.get(c.id)?.offer;
  }
  function available(c: Coach, o?: Offer) {
    const selected = o ?? primary(c);
    if (!selected || !matchesLocation(store, c, selected, format)) return [];
    return market
      .times(c, day, selected)
      .filter(
        (time) =>
          locationAt(c, selected, day, time) &&
          (period !== "evening" || time >= "18:00") &&
          (!hour || time === hour),
      );
  }
  // Preferences rank suggestions; only explicit Explorer controls filter them.
  function preferenceScore(c: Coach) {
    return (
      (pref.sport !== "Tout" &&
      [c.sport, ...(c.disciplines ?? []), ...c.tags].includes(pref.sport)
        ? 4
        : 0) +
      ((discoveries.get(c.id)?.price ?? c.price) <= pref.budget ? 2 : 0) +
      (pref.format !== "Tous" &&
      matchesLocation(store, c, undefined, pref.format)
        ? 1
        : 0) +
      (c.dist !== null && c.dist <= pref.distance ? 1 : 0)
    );
  }
  const results = coaches
    .filter(
      (c) =>
        (live || pref.city.startsWith("Paris") || format === "Visio") &&
        (format === "Visio" || (c.dist !== null && c.dist <= distance)) &&
        discoveries.has(c.id) &&
        discoveries.get(c.id),
    )
    .sort((a, b) =>
      sort === "recommended"
        ? preferenceScore(b) - preferenceScore(a) ||
          (a.dist ?? 999) - (b.dist ?? 999)
        : sort === "price"
          ? discoveries.get(a.id)!.price - discoveries.get(b.id)!.price
          : sort === "rating"
            ? parseFloat((b.rating ?? "0").replace(",", ".")) -
              parseFloat((a.rating ?? "0").replace(",", "."))
            : (a.dist ?? 999) - (b.dist ?? 999),
    );
  const [resultsPage, setResultsPage] = useState(0);
  const resultsPages = Math.max(1, Math.ceil(results.length / 12));
  const visibleResultsPage = Math.min(resultsPage, resultsPages - 1);
  const resultsKey = JSON.stringify([store.account?.id, live, store.preferences.city, sport, query, format, sessionKind, budget, distance, day, dateExplicit, hour, period, sort]);
  useEffect(() => setResultsPage(0), [resultsKey]);
  const route: ProductRoute | null = routeViews.includes(screen)
    ? {
        view: screen,
        ...(screen === "profile" ? { coach: coachId, offer: offerId } : {}),
        ...(screen === "bookingDetail" ? { booking: selectedBooking } : {}),
        ...(screen === "config" ? { section: config } : {}),
        ...(screen === "coach" ? { tab: coachTab } : {}),
        ...(["explore", "profile"].includes(screen)
          ? {
              date: dateExplicit || screen === "profile" ? day : undefined,
              flexible: screen === "profile" && !dateExplicit,
              sport: sport !== "Tout" ? sport : undefined,
              q: query || undefined,
              format: format !== "Tous" ? format : undefined,
              kind: sessionKind !== "Tous" ? sessionKind : undefined,
              budget: budget < 300 ? budget : undefined,
              distance: distance < 10 ? distance : undefined,
              hour: hour || undefined,
              evening: period === "evening",
            }
          : {}),
      }
    : null;
  const browserBack = useProductRoutes({
    ready:
      market.ready &&
      (!live || (market.profileReady && !market.authReturning)) &&
      (!store.account || routedAccount.current === store.account.id),
    route,
    canLeave: () => {
      if (busy || market.pending > 0) return false;
      if (localBack?.consume()) return false;
      if (modal) {
        setModal("");
        return false;
      }
      return true;
    },
    onRoute: (r) => {
      if (live && market.session && !store.account) return;
      if (routeIsPrivate(r.view) && !store.account) {
        requestAuth(["coach", "config"].includes(r.view) ? "account" : r.view, {
          booking: r.booking,
        });
        return;
      }
      if (
        store.account?.role === "coach" &&
        ["explore", "favorites", "bookings", "account"].includes(r.view)
      ) {
        go("coach");
        return;
      }
      if (
        ["coach", "config"].includes(r.view) &&
        store.account?.role !== "coach"
      ) {
        go("explore");
        return;
      }
      if (r.view === "welcome" && store.account) {
        go(store.account.role === "coach" ? "coach" : "explore");
        return;
      }
      setModal("");
      setSelectedRange(null);
      setDateExplicit(!!r.date && !r.flexible);
      setDay(r.date ?? today());
      setSport(r.sport ?? "Tout");
      setQuery(r.q ?? "");
      setFormat(r.format ?? "Tous");
      setSessionKind(r.kind ?? "Tous");
      setBudget(r.budget ?? 300);
      setDistance(r.distance ?? 10);
      setHour(r.hour ?? "");
      setPeriod(r.evening ? "evening" : "all");
      if (r.coach) setCoachId(r.coach);
      setOfferId(r.offer ?? "");
      if (r.booking) setSelectedBooking(r.booking);
      if (r.section) setConfig(r.section);
      if (r.tab) setCoachTab(r.tab);
      if (r.view === "profile" && r.coach && !r.date) {
        const target = coaches.find((c) => c.id === r.coach);
        const next =
          target &&
          discoveryMatch(store, target, {
            sport: r.sport ?? "Tout",
            query: r.q ?? "",
            kind: r.kind ?? "Tous",
            format: r.format ?? "Tous",
            budget: r.budget ?? 300,
            day: today(),
            flexible: true,
            hour: r.hour ?? "",
            evening: !!r.evening,
          });
        if (next) {
          setDay(next.day);
          if (!r.offer) setOfferId(next.offer.id);
        }
      }
      const index = history.current.findLastIndex(
        (x) =>
          x.screen === r.view &&
          (r.view !== "config" || x.config === r.section),
      );
      if (index >= 0) history.current = history.current.slice(0, index);
      else if (rootScreens.includes(r.view)) history.current = [];
      else if (!history.current.length && r.view === "config")
        history.current = [
          {
            screen: "coach",
            coachTab: "settings",
            config: r.section ?? "profile",
            focus: "",
            day,
            coachId,
            offerId,
            selectedBooking,
          },
        ];
      setFocus("");
      setScreen(r.view);
    },
  });
  async function shareCoach() {
    if (!coach) return;
    const url = productRouteURL(
      Platform.OS === "web" ? window.location.href : "partant://open",
      { view: "profile", coach: coach.id },
    );
    if (Platform.OS === "web" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      setNotice("Lien du profil copié.");
    } else
      await Share.share({ message: `${coach.name} sur Partant : ${url}`, url });
  }
  function chooseTime(
    c: Coach,
    time: string,
    o?: Offer,
    selectedDay = day,
    preferredFormat = format,
    seats?: number,
  ) {
    const selected =
      o ??
      store.offers.find(
        (o) =>
          o.coach === c.id &&
          o.active &&
          market.times(c, selectedDay, o).includes(time),
      );
    if (!selected || !formatsAt(store, c, selected, selectedDay, time).length) {
      setNotice(
        "Les lieux de cette prestation doivent être configurés par le coach.",
      );
      return;
    }
    const real = market.remoteSlots.find(
      (s) =>
        s.coach_id === c.id &&
        s.offer_id === selected.id &&
        s.day === selectedDay &&
        s.time === time,
    );
    const group = (store.groups ?? []).find(
      (g) =>
        g.offer.id === selected.id && g.day === selectedDay && g.time === time,
    );
    setCoachId(c.id);
    setOfferId(selected.id);
    setEditBookingOffer(false);
    const chosenFormat =
      group?.format ??
      formatsAt(store, c, selected, selectedDay, time).find(
        (id) =>
          id === preferredFormat ||
          coachLocations(store, c)[id]?.type === preferredFormat,
      ) ??
      formatsAt(store, c, selected, selectedDay, time).sort(
        (a, b) =>
          offerDisplayPrice(store, c, selected, a).price -
          offerDisplayPrice(store, c, selected, b).price,
      )[0] ??
      "";
    const nextDraft: Booking = {
      id: Crypto.randomUUID(),
      coach: c.id,
      clientId: store.account?.id ?? "",
      clientName: store.account?.name ?? "",
      day: selectedDay,
      time,
      duration: group?.offer.duration ?? selected.duration,
      offerId: selected.id,
      serviceName: selected.name,
      kind: selected.kind,
      format: chosenFormat,
      locationName:
        group?.locationName ?? locationLabel(store, c, chosenFormat),
      locationInstructions:
        group?.locationInstructions ??
        coachLocations(store, c)[chosenFormat]?.instructions ??
        "",
      seats: seats ?? (selected.kind === "Duo" ? 2 : 1),
      price: group?.offer.price ?? selected.price,
      goal: pref.goal,
      address:
        real?.location ??
        group?.address ??
        offerAddress(store, c, chosenFormat),
      status: "confirmed",
      slotId: real?.id,
      cancelHours: group?.cancelHours ?? configFor(store, c.id).cancelHours,
    };
    nextDraft.price = quotePrice(store, nextDraft, group?.offer ?? selected);
    setDraft(nextDraft);
    go("setup");
  }
  function chooseOffer(o: Offer) {
    if (!coach) return;
    setOfferId(o.id);
    setEditBookingOffer(false);
    if (o.kind === "Groupe") {
      go("profile");
      setOfferId(o.id);
      setNotice(
        "Choisissez le cours collectif auquel vous souhaitez participer.",
      );
      return;
    }
    if (draft) {
      const time = market.times(coach, draft.day, o).includes(draft.time)
        ? draft.time
        : "";
      const format = formatsAt(store, coach, o, draft.day, time)[0] ?? "";
      const next = {
        ...draft,
        offerId: o.id,
        serviceName: o.name,
        kind: o.kind,
        duration: o.duration,
        format,
        time,
        locationName: locationLabel(store, coach, format),
        locationInstructions:
          coachLocations(store, coach)[format]?.instructions ?? "",
        address: offerAddress(store, coach, format),
        seats: o.kind === "Duo" ? 2 : 1,
      };
      setDraft({ ...next, price: quotePrice(store, next, o) });
    }
  }

  async function toCheckout() {
    if (!draft?.time) {
      setModal("date");
      return;
    }
    if (!store.account || store.account.role !== "client") {
      if (live) {
        requestAuth("setup", { draft });
        return;
      }
      setPendingCheckout(true);
      setRole("client");
      if (!live) setEmail("alex@example.test");
      setSignup(false);
      go("login");
      return;
    }
    if (draft) {
      const o = store.offers.find((o) => o.id === draft.offerId);
      if (o) {
        const g = store.groups?.find(
          (g) =>
            g.offer.id === o.id && g.day === draft.day && g.time === draft.time,
        );
        const cfg = configFor(store, draft.coach);
        if (draft.format === "Domicile") {
          if (!draft.address.trim())
            throw Error("Indiquez votre adresse de rendez-vous.");
          const place = cfg.locations?.Domicile;
          if (!place?.sector)
            throw Error("Le coach doit préciser sa zone de déplacement.");
          const [addresses, centers] = await Promise.all([
            searchAddresses(draft.address),
            place.areaCenter
              ? Promise.resolve([place.areaCenter])
              : searchAddresses(place.sector),
          ]);
          if (!addresses.length || !centers.length)
            throw Error(
              "Sélectionnez une adresse reconnue pour vérifier la zone de déplacement.",
            );
          assertHomeZone(place, draft.address, {
            [draft.address]: addresses[0],
            [place.sector]: centers[0],
          });
        }
        setDraft({
          ...draft,
          price: quotePrice(store, draft, g?.offer ?? o),
          cancelHours: g?.cancelHours ?? cfg.cancelHours,
          preparation: { ...cfg.preparation },
        });
      }
    }
    go("checkout");
  }
  function startAttempt() {
    if (!draft) return;
    const next = W.beginPayment(store, draft, paymentMethod);
    setAttemptId(next.attempts!.at(-1)!.id);
    setStore(next);
    go("payment");
  }
  async function finish() {
    if (!draft) return;
    let id = draft.id;
    if (live) id = await market.book(draft);
    else setStore(W.paymentResult(store, attemptId, "success"));
    setSelectedBooking(id);
    go("confirmation");
  }
  async function requestEmailLink() {
    setEmailFeedback("");
    setAuthFeedback("");
    try {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
        throw Error("Indiquez une adresse e-mail valide.");
      if (live) {
        if (Date.now() < emailRetryAt.current) return;
        await market.sendCode(email.trim(), signup, name.trim(), role);
        setCodeRecipient(email.trim().toLowerCase());
        pauseEmailRequests();
        setShowEmailCode(false);
      }
      go("code");
    } catch (error) {
      if (live && isEmailRateLimit(error)) pauseEmailRequests();
      setEmailFeedback(errorMessage(error));
    }
  }
  async function verify() {
    if (live) {
      newRegistration.current = signup;
      await market.verifyCode(email.trim(), code.trim(), name.trim(), role);
      setCode("");
      return;
    } else {
      if (code !== "123456")
        throw Error("Utilisez le code de démonstration 123456.");
      setStore(W.loginDemo(store, email, name, role, signup));
    }
    setCode("");
    if (pendingCheckout) {
      setPendingCheckout(false);
      go("checkout");
    } else if (role === "coach") go("coach");
    else if (signup) {
      setStep(0);
      go("onboarding");
    } else go("explore");
  }
  function resetFilters() {
    setDateExplicit(false);
    setSessionKind("Tous");
    setSort("recommended");
    setWeek(0);
    setSport("Tout");
    setQuery("");
    setBudget(300);
    setDistance(10);
    setFormat("Tous");
    setPeriod("all");
    setHour("");
    setDay(today());
  }
  function dateStrip(
    onSelect: (d: string) => void = (next) => {
      setDay(next);
      setDateExplicit(true);
    },
  ) {
    const start = addDays(today(), week * 7);
    return (
      <View style={{ gap: 12 }}>
        <Row between>
          <IconButton
            name="back"
            light
            label="Semaine précédente"
            onPress={() => setWeek(Math.max(0, week - 1))}
          />
          <P small bold>
            {new Intl.DateTimeFormat("fr-FR", {
              month: "long",
              year: "numeric",
            }).format(new Date(start + "T12:00:00"))}
          </P>
          <IconButton
            name="arrow"
            light
            label="Semaine suivante"
            onPress={() => setWeek(Math.min(12, week + 1))}
          />
        </Row>
        <OptionsRail wrap={webWide}>
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(start, i),
              selected = d === day;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={dayLabel(d)}
                accessibilityState={{ selected }}
                key={d}
                onPress={() => onSelect(d)}
                style={[
                  styles.dateButton,
                  selected && { backgroundColor: t.ink },
                ]}
              >
                <P small style={{ color: selected ? "#fff" : t.ink }}>
                  {new Intl.DateTimeFormat("fr-FR", { weekday: "short" })
                    .format(new Date(d + "T12:00:00"))
                    .replace(".", "")}
                </P>
                <P
                  bold
                  style={{ fontSize: 18, color: selected ? "#fff" : t.ink }}
                >
                  {d.slice(-2)}
                </P>
              </Pressable>
            );
          })}
        </OptionsRail>
      </View>
    );
  }
  function slots(c: Coach, o?: Offer) {
    return (
      <Row wrap style={{ gap: 7 }}>
        {available(c, o).map((time) => (
          <Pressable
            accessibilityRole="button"
            key={time}
            onPress={() => chooseTime(c, time, o)}
            style={styles.slot}
          >
            <P style={{ fontFamily: t.medium, fontSize: 15 }}>{time}</P>
          </Pressable>
        ))}
        {!available(c, o).length && (
          <P muted>
            Aucun créneau correspondant. Choisissez une autre date ou ajustez
            l’heure.
          </P>
        )}
      </Row>
    );
  }
  function summary(b: Booking) {
    const c = coaches.find((c) => c.id === b.coach);
    return (
      <Row style={{ gap: 14 }}>
        <Photo
          uri={c?.photoUri}
          index={c?.photo ?? null}
          height={54}
          style={{ width: 70, borderRadius: 8 }}
        />
        <View style={{ flex: 1 }}>
          <P bold>{c?.name ?? "Votre coach"}</P>
          <P muted style={{ fontSize: 14 }}>
            {b.serviceName} · {b.duration} min
          </P>
        </View>
      </Row>
    );
  }
  function card(c: Coach) {
    const match = discoveries.get(c.id);
    const shown =
      match?.offer ?? store.offers.find((o) => o.coach === c.id && o.active);
    const times = match?.times ?? [];
    const cardDay = match?.day ?? day;
    return (
      <View
        key={c.id}
        style={[
          styles.card,
          webWide && {
            marginHorizontal: 0,
            width: map ? "100%" : width >= 1660 ? "31.5%" : "48%",
            borderBottomWidth: 0,
            marginBottom: 20,
          },
        ]}
        testID={webWide ? "desktop-coach-card" : undefined}
      >
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Voir le profil de ${c.name}`}
            onPress={() => openProfile(c)}
          >
            <Photo
              uri={c.photoUri}
              index={c.photo}
              height={webWide ? 220 : (pageWidth - 48) / 2.6}
              style={{ borderRadius: 12 }}
              label={`Portrait de ${c.name}`}
            >
              {c.verified && (
                <View style={styles.photoBadge}>
                  <Icon name="shield" size={17} />
                  <P small style={{ fontFamily: t.medium }}>
                    Profil vérifié
                  </P>
                </View>
              )}
            </Photo>
          </Pressable>
          <View style={{ position: "absolute", top: 10, right: 10 }}>
            <IconButton
              name="heart"
              white
              filled={store.favorites.includes(c.id)}
              label={
                store.favorites.includes(c.id)
                  ? `Retirer ${c.name} des favoris`
                  : `Ajouter ${c.name} aux favoris`
              }
              onPress={() => favorite(c.id)}
            />
          </View>
        </View>
        <Row between style={{ marginTop: 10 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => openProfile(c)}
            style={{ minHeight: 44, justifyContent: "center", flex: 1 }}
          >
            <H2 style={{ fontSize: 18 }}>{c.name}</H2>
          </Pressable>
          {c.rating && (
            <P small>
              ★ {c.rating}{" "}
              <P small muted>
                ({c.reviews})
              </P>
            </P>
          )}
        </Row>
        <Row between>
          <P muted style={{ fontSize: 14, flex: 1 }}>
            {shown?.discipline ?? c.sport}
          </P>
          <P bold style={{ fontSize: 20 }}>
            {match?.variablePrice ? "Dès " : ""}
            {euro(match?.price ?? shown?.price ?? c.price)}{" "}
            <P small muted>
              /{" "}
              {shown?.kind === "Groupe"
                ? "pers."
                : shown?.kind === "Duo"
                  ? "pour 2"
                  : `${shown?.duration ?? 60} min`}
            </P>
          </P>
        </Row>
        <P muted style={{ fontSize: 14, marginTop: 4 }}>
          {shown ? `${shown.name} · ` : ""}
          {c.area}
          {c.dist !== null ? ` · ${String(c.dist).replace(".", ",")} km` : ""}
        </P>
        <Row style={{ marginTop: 12, marginBottom: 8, gap: 6 }}>
          <Icon name="clock" size={17} />
          <P small style={{ fontSize: 12, fontFamily: t.medium }}>
            {cardDay === today()
              ? "Aujourd’hui"
              : cardDay === addDays(today(), 1)
                ? "Demain"
                : dayLabel(cardDay, true)}{" "}
            <P small muted style={{ fontSize: 12 }}>
              · Réservation immédiate
            </P>
          </P>
        </Row>
        <Row style={{ gap: 7 }}>
          {times.slice(0, 3).map((time) => (
            <Pressable
              accessibilityRole="button"
              key={time}
              onPress={() =>
                chooseTime(c, time, shown, cardDay, match?.format ?? format)
              }
              style={styles.slot}
            >
              <P style={{ fontFamily: t.medium, fontSize: 15 }}>{time}</P>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Toutes les disponibilités de ${c.name}`}
            onPress={() => openProfile(c)}
            style={[styles.slot, { paddingHorizontal: 11, minWidth: 44 }]}
          >
            <Icon name="arrow" size={17} />
          </Pressable>
        </Row>
        <Row between style={{ marginTop: 10 }}>
          <P small muted>
            {[...new Set(c.formats.map((f) => locationLabel(store, c, f)))]
              .slice(0, 2)
              .join(" · ")}{" "}
            ·{" "}
            {match?.format === "Domicile"
              ? "Déplacement inclus"
              : "Prix de la séance"}
          </P>
          {webWide && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (comparison.includes(c.id))
                  setComparison(comparison.filter((x) => x !== c.id));
                else if (comparison.length < 2)
                  setComparison([...comparison, c.id]);
                else setNotice("Deux coachs maximum pour comparer.");
              }}
              style={{ minHeight: 44, justifyContent: "center" }}
            >
              <P small muted style={{ fontSize: 12 }}>
                {comparison.includes(c.id) ? "✓ Sélectionné" : "+ Comparer"}
              </P>
            </Pressable>
          )}
        </Row>
      </View>
    );
  }
  function empty(
    title: string,
    copy: string,
    label = "Explorer les coachs",
    action = () => go("explore"),
  ) {
    return (
      <View style={styles.empty}>
        <Icon name="search" />
        <H2 style={{ textAlign: "center" }}>{title}</H2>
        <P muted style={{ fontSize: 14, textAlign: "center", maxWidth: 310 }}>
          {copy}
        </P>
        <Button onPress={action}>{label}</Button>
      </View>
    );
  }
  const bottom = ["explore", "favorites", "bookings", "account"].includes(
    screen,
  );
  const coachBottom =
    screen === "coach" ||
    (store.account?.role === "coach" &&
      ["messages", "notifications", "chat"].includes(screen));
  const barTitle: Record<string, string> = {
    login: role === "coach" ? "Espace coach" : "Espace particulier",
    code: "Connexion",
    completeAccount: "Créer mon espace",
    "become-coach": "Devenir coach",
    "client-history": "Mes anciennes séances client",
    confirmation: "Séance confirmée",
    onboarding: "Votre rythme",
    profile: "Votre coach",
    setup: "Votre séance",
    checkout: "Récapitulatif",
    payment: "Votre paiement",
    bookingDetail: "Votre séance",
    config:
      config === "dates"
        ? "Modifier une date"
        : config === "blocks"
          ? "Mon indisponibilité"
          : config === "groups"
            ? "Mes cours en groupe"
            : (reference.coachSections.find((x) => x[0] === config)?.[2] ??
              "Réglages"),
    notifications: "Vos notifications",
    messages: "Mes messages",
    chat: "Votre conversation",
  };
  let content: React.ReactNode = null;
  let sticky: React.ReactNode = null;
  if (screen === "welcome")
    content = (
      <>
        <View style={styles.entryHero}>
          <View style={{ marginBottom: 36 }}>
            <Wordmark light />
          </View>
          <Eyebrow light style={{ fontSize: 11 }}>
            LE SPORT COMMENCE PAR UNE RENCONTRE.
          </Eyebrow>
          <H1
            style={{
              color: "#fff",
              fontSize: 34,
              lineHeight: 35.7,
              marginTop: 18,
              marginBottom: 14,
            }}
          >
            Un coach.{"\n"}Votre rythme.
          </H1>
          <Row style={{ gap: 9, marginTop: 20 }}>
            {[0, 1, 2].map((i) => (
              <Photo
                key={i}
                index={i}
                height={80}
                style={{
                  flex: 1,
                  borderTopLeftRadius: 60,
                  borderTopRightRadius: 60,
                  borderBottomLeftRadius: 14,
                  borderBottomRightRadius: 14,
                  transform: [{ translateY: i === 1 ? -12 : 0 }],
                }}
              />
            ))}
          </Row>
        </View>
        <Section style={styles.sheet}>
          <H2 style={{ marginBottom: 16 }}>Bienvenue chez Partant.</H2>
          <P muted style={{ marginBottom: 14 }}>
            Comment voulez-vous nous rejoindre ?
          </P>
          <Choice
            title="Je veux bouger"
            description="Trouver un coach et réserver mes séances"
            active={role === "client"}
            onPress={() => {
              setRole("client");
              if (!live) setEmail("alex@example.test");
            }}
          />
          <Choice
            title="Je suis coach"
            description="Développer mon activité, simplement"
            active={role === "coach"}
            onPress={() => {
              setRole("coach");
              if (!live) setEmail("thomas@example.test");
            }}
          />
          <Button
            icon="arrow"
            style={{ marginTop: 24 }}
            onPress={() => {
              setSignup(false);
              go("login");
            }}
          >
            Me connecter
          </Button>
          <TextButton
            onPress={() => {
              setSignup(true);
              go("login");
            }}
          >
            Créer mon compte
          </TextButton>
          <TextButton muted onPress={() => go("explore")}>
            Explorer sans compte
          </TextButton>
          <P small muted style={{ textAlign: "center", marginTop: 12 }}>
            {live
              ? "Application de développement · aucun paiement"
              : "Prototype · aucune authentification réelle"}
          </P>
        </Section>
      </>
    );
  if (screen === "completeAccount")
    content = (
      <Section>
        <H1>Faisons connaissance.</H1>
        <P muted>
          Votre connexion est confirmée. Complétez votre espace pour commencer.
        </P>
        <PrivacyLinks go={go} role={role} live={live} creation />
        <Field label="Votre prénom et nom" value={name} onChange={setName} />
        <Choice
          title="Je veux bouger"
          active={role === "client"}
          onPress={() => setRole("client")}
        />
        <Choice
          title="Je suis coach"
          active={role === "coach"}
          onPress={() => setRole("coach")}
        />
        {!!authFeedback && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{ marginTop: 16 }}
          >
            <Note>{authFeedback}</Note>
          </View>
        )}
        <Button
          disabled={busy}
          onPress={() =>
            run(async () => {
              if (name.trim().length < 2) throw Error("Précisez votre nom.");
              newRegistration.current = true;
              await market.finishSocial(name.trim(), role);
            })
          }
        >
          Créer mon espace
        </Button>
        <TextButton
          onPress={() =>
            run(async () => {
              await market.signOut();
              go("welcome");
            })
          }
        >
          Utiliser un autre compte
        </TextButton>
      </Section>
    );
  if (screen === "login")
    content = (
      <Section>
        <Wordmark />
        <H1 style={{ marginTop: 40, marginBottom: 12 }}>
          {signup ? "Votre prochaine étape." : "Heureux de vous revoir."}
        </H1>
        <P muted>
          {role === "coach"
            ? "Retrouvez votre activité et vos prochains clients."
            : "Retrouvez vos coachs, vos séances et vos échanges."}
        </P>
        <PrivacyLinks go={go} role={role} live={live} creation={signup} />
        <View style={{ marginTop: 24 }}>
          {signup && (
            <Field
              label="Votre prénom et nom"
              value={name}
              onChange={setName}
            />
          )}
          <Field
            label={live ? "Adresse e-mail" : "Adresse e-mail de démonstration"}
            value={email}
            error={
              emailAttempts && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
                ? "Saisissez une adresse e-mail valide."
                : undefined
            }
            focusRequest={
              emailAttempts && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
                ? emailAttempts
                : 0
            }
            onChange={setEmail}
          />
          <Button
            disabled={busy || (live && emailWait > 0)}
            onPress={() => {
              setEmailAttempts((n) => n + 1);
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
              run(requestEmailLink);
            }}
          >
            {live && emailWait > 0
              ? `Patienter ${emailWait} s avant un nouvel essai`
              : "Continuer avec mon e-mail"}
          </Button>
          {live &&
            codeRecipient === email.trim().toLowerCase() &&
            !!codeRecipient && (
              <TextButton
                onPress={() => {
                  if (!busy) go("code");
                }}
              >
                Reprendre ma connexion par e-mail
              </TextButton>
            )}
          {!!emailFeedback && (
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={{ marginTop: 16 }}
            >
              <Note>{emailFeedback}</Note>
            </View>
          )}
        </View>
        {live && (providers.google || providers.apple) && (
          <View style={{ gap: 12, marginTop: 24 }}>
            {(["google", "apple"] as const)
              .filter((p) => providers[p])
              .map((p) =>
                p === "apple" && Platform.OS === "ios" ? (
                  <AppleSignInButton
                    key={p}
                    disabled={busy}
                    onPress={() =>
                      run(async () => {
                        await signInSocial("apple", {
                          name: signup ? name : "",
                          role,
                        });
                      })
                    }
                  />
                ) : (
                  <Button
                    key={p}
                    light
                    disabled={busy}
                    onPress={() =>
                      run(async () => {
                        await signInSocial(p, {
                          name: signup ? name : "",
                          role,
                        });
                      })
                    }
                  >
                    Continuer avec {p === "google" ? "Google" : "Apple"}
                  </Button>
                ),
              )}
          </View>
        )}
        {!!authFeedback && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{ marginTop: 16 }}
          >
            <Note>{authFeedback}</Note>
          </View>
        )}
        <Note style={{ marginTop: 24 }}>
          {live ? (
            "Recevez un lien personnel dans votre boîte e-mail. Touchez-le pour vous connecter à Partant, sans mot de passe."
          ) : (
            <P style={{ fontSize: 14 }}>
              Démo : aucun e-mail ne sera envoyé. Le code à saisir à l’étape
              suivante est{" "}
              <P bold style={{ fontSize: 14 }}>
                123456
              </P>
              . N’utilisez pas de mot de passe réel.
            </P>
          )}
        </Note>
        <TextButton style={{ marginTop: 24 }} onPress={() => go("explore")}>
          Explorer sans compte
        </TextButton>
      </Section>
    );
  if (screen === "code")
    content = (
      <Section>
        <Eyebrow>UNE DERNIÈRE ÉTAPE</Eyebrow>
        <H1 style={{ marginTop: 20, marginBottom: 12 }}>
          {live && !showEmailCode
            ? "Votre lien vous attend."
            : "C’est bien vous."}
        </H1>
        <P muted>
          {live
            ? `Consultez votre boîte e-mail : ${email}.`
            : "Dans la version réelle, un lien serait envoyé à votre adresse e-mail."}
        </P>
        {live && !showEmailCode ? (
          <View style={{ marginTop: 24 }}>
            <Note>
              Touchez le lien dans le dernier e-mail reçu pour confirmer votre
              connexion. Ouvrez-le sur ce même appareil pour revenir dans
              Partant.
            </Note>
            <P small muted style={{ marginVertical: 20 }}>
              Pensez à vérifier les courriers indésirables. Aucun code n’est
              demandé pour ce lien.
            </P>
            <Button
              light
              disabled={busy || emailWait > 0}
              onPress={() => {
                setEmailAttempts((n) => n + 1);
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
                run(requestEmailLink);
              }}
            >
              {emailWait > 0
                ? `Renvoyer le lien dans ${emailWait} s`
                : "Renvoyer le lien"}
            </Button>
            <TextButton onPress={back}>Modifier l’adresse e-mail</TextButton>
            <TextButton
              muted
              onPress={() => {
                setShowEmailCode(true);
                setAuthFeedback("");
              }}
            >
              Mon e-mail contient un code
            </TextButton>
          </View>
        ) : (
          <View style={{ marginTop: 24 }}>
            {live && (
              <P muted style={{ marginBottom: 16 }}>
                Saisissez uniquement le code indiqué dans votre e-mail. Si vous
                avez reçu un lien, utilisez-le directement.
              </P>
            )}
            <Field
              label={live ? "Code reçu par e-mail" : "Code de démonstration"}
              autoComplete={live ? "one-time-code" : "off"}
              value={code}
              onChange={setCode}
              numeric
            />
            <Button disabled={busy} onPress={() => run(verify)}>
              Me connecter
            </Button>
            {live && (
              <TextButton
                onPress={() => {
                  setShowEmailCode(false);
                  setAuthFeedback("");
                }}
              >
                Mon e-mail contient un lien
              </TextButton>
            )}
          </View>
        )}
        {!!(authFeedback || emailFeedback) && (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{ marginTop: 16 }}
          >
            <Note>{authFeedback || emailFeedback}</Note>
          </View>
        )}
        {!live && (
          <Note style={{ marginTop: 24 }}>Code de démonstration : 123456</Note>
        )}
      </Section>
    );
  if (screen === "onboarding")
    content = (
      <Section>
        <ClientStart
          sport={pref.sport}
          city={pref.city}
          onSport={(s) =>
            setStore((x) => ({
              ...x,
              preferences: changeSport(x.preferences, s),
            }))
          }
          onSector={() => setModal("location")}
          onDone={() => {
            resetFilters();
            go("explore");
          }}
        />
      </Section>
    );
  if (screen === "explore")
    content = (
      <>
        <View style={[styles.top, { paddingTop: webWide ? 16 : 8, paddingBottom: webWide ? 32 : 28 }]}>
          <Row between>
            <Wordmark light />
            <Pressable
              accessibilityRole="button"
              onPress={() => setModal("location")}
              style={{
                maxWidth: "65%",
                minHeight: 44,
                justifyContent: "center",
              }}
            >
              <Row style={{ gap: 5 }}>
                <Icon name="pin" size={17} color="#fff" />
                <P style={{ color: "#fff", fontSize: 14, flexShrink: 1 }}>
                  {pref.city}
                </P>
                <Icon name="down" size={17} color="#fff" />
              </Row>
            </Pressable>
          </Row>
          <H1
            style={{
              color: "#fff",
              marginTop: webWide ? 14 : 8,
              marginBottom: 8,
            }}
          >
            On bouge quand ?
          </H1>
          {webWide && <P style={{ color: "#c6c6c6", fontSize: 14 }}>
            Trouvez votre coach. Réservez votre moment.
          </P>}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: webWide ? 16 : 12, marginRight: -24 }}
            contentContainerStyle={{ gap: 8, paddingRight: 24 }}
          >
            <Chip
              dark
              active={!dateExplicit}
              onPress={() => {
                setDateExplicit(false);
                setHour("");
                setPeriod("all");
              }}
            >
              Prochainement
            </Chip>
            <Chip
              dark
              active={
                dateExplicit && day === today() && period === "all" && !hour
              }
              onPress={() => {
                setDay(today());
                setDateExplicit(true);
                setPeriod("all");
                setHour("");
              }}
            >
              Aujourd’hui
            </Chip>
            <Chip
              dark
              active={dateExplicit && day === today() && period === "evening"}
              onPress={() => {
                setDay(today());
                setDateExplicit(true);
                setPeriod("evening");
                setHour("");
              }}
            >
              Ce soir
            </Chip>
            <Chip
              dark
              active={dateExplicit && day === addDays(today(), 1) && !hour}
              onPress={() => {
                setDay(addDays(today(), 1));
                setDateExplicit(true);
                setPeriod("all");
                setHour("");
              }}
            >
              Demain
            </Chip>
            <Chip
              dark
              icon="calendar"
              active={dateExplicit && (!!hour || day > addDays(today(), 1))}
              onPress={() => setModal("date")}
            >
              {dateExplicit && (hour || day > addDays(today(), 1))
                ? dayLabel(day, true) + (hour ? " · " + hour : "")
                : "Date & heure"}
            </Chip>
          </ScrollView>
        </View>
        <View style={styles.sheet}>
          {store.account?.role === "client" &&
            (() => {
              const own = store.bookings.filter(
                (b) =>
                  b.clientId === store.account!.id && b.status !== "cancelled",
              );
              const upcoming = own
                .filter(
                  (b) =>
                    b.status === "confirmed" && instant(b.day, b.time) > now(),
                )
                .sort((a, b) =>
                  (a.day + a.time).localeCompare(b.day + b.time),
                )[0];
              const last = own
                .filter((b) => b.status === "completed")
                .sort((a, b) =>
                  (b.day + b.time).localeCompare(a.day + a.time),
                )[0];
              return upcoming ? (
                <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
                  <Setting compact={!webWide}
                    title="Votre prochaine séance"
                    description={`${dayLabel(upcoming.day, true)} · ${upcoming.time} · ${upcoming.serviceName}`}
                    onPress={() => {
                      setSelectedBooking(upcoming.id);
                      go("bookingDetail");
                    }}
                  />
                </View>
              ) : last && coaches.some((c) => c.id === last.coach) ? (
                <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
                  <Setting compact={!webWide}
                    title="Retrouver votre coach"
                    description={coaches.find((c) => c.id === last.coach)!.name}
                    onPress={() =>
                      reopenCoach(coaches.find((c) => c.id === last.coach)!)
                    }
                  />
                </View>
              ) : null;
            })()}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: webWide ? 12 : 8,
              gap: 22,
            }}
          >
            {sportItems.map(([label, icon]) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: sport === label }}
                aria-pressed={sport === label}
                key={label}
                onPress={() =>
                  label === "Autres" ? setModal("sports") : setSport(label)
                }
                style={{
                  minWidth: 50,
                  alignItems: "center",
                  gap: 4,
                  paddingTop: 6,
                  paddingBottom: webWide ? 12 : 8,
                  borderBottomWidth: sport === label ? 3 : 0,
                  borderColor: t.ink,
                }}
              >
                <Icon
                  name={icon}
                  size={28}
                  color={sport === label ? t.ink : t.muted}
                />
                <P
                  style={{
                    fontSize: 13,
                    color: sport === label ? t.ink : t.muted,
                    fontFamily: sport === label ? t.bold : t.font,
                  }}
                >
                  {label}
                </P>
              </Pressable>
            ))}
          </ScrollView>
          <Row
            style={{
              marginHorizontal: 24,
              marginTop: webWide ? 14 : 10,
              paddingLeft: 16,
              paddingRight: 6,
              paddingVertical: 2,
              borderRadius: 99,
              backgroundColor: t.fog,
              gap: 10,
            }}
          >
            <Icon name="search" size={17} />
            <TextInput
              accessibilityLabel="Rechercher un sport, un coach ou un quartier"
              value={query}
              onChangeText={setQuery}
              placeholder="Un sport, un coach, un quartier"
              style={{
                flex: 1,
                minWidth: 0,
                height: 44,
                fontFamily: t.font,
                fontSize: 14,
                color: t.ink,
              }}
            />
            <IconButton
              name="filter"
              label="Filtres"
              onPress={() => setModal("filters")}
            />
          </Row>
          {webWide ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              gap: 8,
              paddingHorizontal: 24,
              paddingTop: 12,
            }}
          >
            {["Tous", "Individuel", "Duo", "Groupe"].map((kind) => (
              <Chip
                key={kind}
                active={sessionKind === kind}
                onPress={() => setSessionKind(kind)}
              >
                {kind}
              </Chip>
            ))}
          </ScrollView>
          ) : sessionKind !== "Tous" ? (
            <Row style={{ paddingHorizontal: 24, paddingTop: 8 }}><Chip onPress={() => setSessionKind("Tous")}>{sessionKind} ×</Chip></Row>
          ) : null}
          {(budget < 300 || distance < 10 || format !== "Tous") && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                gap: 8,
                paddingHorizontal: 24,
                paddingTop: 12,
              }}
            >
              {budget < 300 && (
                <Chip onPress={() => setBudget(300)}>Jusqu’à {budget} € ×</Chip>
              )}
              {distance < 10 && (
                <Chip onPress={() => setDistance(10)}>
                  {distance} km max. ×
                </Chip>
              )}
              {format !== "Tous" && (
                <Chip onPress={() => setFormat("Tous")}>{format} ×</Chip>
              )}
            </ScrollView>
          )}
          <Row
            between
            style={{
              paddingHorizontal: 24,
              paddingTop: webWide ? 16 : 12,
              paddingBottom: webWide ? 14 : 10,
            }}
          >
            <View style={{ flex: 1 }}>
              <H2 style={{ fontSize: 18 }}>
                {period === "evening"
                  ? "Votre séance de ce soir"
                  : "Des coachs, tout près."}
              </H2>
              <P small style={{ marginTop: 3 }}>
                {results.length} disponible{results.length === 1 ? "" : "s"} ·{" "}
                {dateExplicit ? dayLabel(day, true) : "prochains créneaux"}
              </P>
            </View>
            <Row>
              <TextButton onPress={() => setModal("sort")}>Trier</TextButton>
              <IconButton
                name={map ? "all" : "map"}
                light
                label={map ? "Voir la liste" : "Voir la carte"}
                onPress={() => setMap(!map)}
              />
            </Row>
          </Row>
          {comparison.length > 0 && (
            <Row
              between
              style={{
                marginHorizontal: 24,
                marginBottom: 16,
                padding: 12,
                backgroundColor: t.ink,
                borderRadius: 12,
              }}
            >
              <P small style={{ color: "#fff" }}>
                {comparison.length}/2 coachs sélectionnés
              </P>
              <Pressable
                accessibilityRole="button"
                disabled={comparison.length < 2}
                onPress={() => setModal("compare")}
              >
                <P
                  style={{
                    fontSize: 14,
                    color: "#fff",
                    opacity: comparison.length < 2 ? 0.35 : 1,
                  }}
                >
                  Comparer →
                </P>
              </Pressable>
            </Row>
          )}
          {map ? (
            <View
              style={
                webWide
                  ? {
                      flexDirection: "row",
                      gap: 24,
                      padding: 24,
                      alignItems: "flex-start",
                    }
                  : undefined
              }
            >
              <View
                style={
                  webWide ? { flex: 1, minWidth: 0 } : { marginHorizontal: 16 }
                }
              >
                <CoachMap
                  points={results.flatMap((c) =>
                    Object.entries(coachLocations(store, c))
                      .filter(
                        ([_, p]) =>
                          p.coordinates &&
                          p.type !== "Domicile" &&
                          p.type !== "Chez le coach" &&
                          p.type !== "Visio",
                      )
                      .map(([id, p]) => ({
                        id: c.id,
                        latitude: p.coordinates!.latitude,
                        longitude: p.coordinates!.longitude,
                        name: c.name,
                        label: euro(discoveries.get(c.id)?.price ?? c.price),
                      })),
                  )}
                  onSelect={setMapCoach}
                />
                <P small muted style={{ marginTop: 10 }}>
                  Les lieux publics dont l’adresse est localisée apparaissent
                  sur la carte. Les adresses privées restent masquées.
                </P>
                {!results.some((c) =>
                  Object.values(coachLocations(store, c)).some(
                    (p) =>
                      p.coordinates &&
                      !["Domicile", "Chez le coach", "Visio"].includes(p.type),
                  ),
                ) && (
                  <Note>
                    Aucun lieu localisé pour ces résultats. Retrouvez tous les
                    coachs dans la liste.
                  </Note>
                )}
              </View>
              {results.length > 0 && (
                <View
                  style={
                    webWide
                      ? { width: "42%", minWidth: 280 }
                      : { marginTop: 20 }
                  }
                >
                  {card(results.find((c) => c.id === mapCoach) ?? results[0])}
                </View>
              )}
            </View>
          ) : results.length ? (
            <View
              style={
                webWide
                  ? {
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 24,
                      paddingHorizontal: 24,
                    }
                  : undefined
              }
            >
              {results.slice(visibleResultsPage * 12, (visibleResultsPage + 1) * 12).map(card)}
              <View style={{ width: "100%", paddingHorizontal: webWide ? 0 : 24 }}><PagingControls label="Coachs" page={visibleResultsPage} pages={resultsPages} onChange={(page) => { setResultsPage(page); scroll.current?.scrollTo({ y: 0, animated: false }); }} /></View>
            </View>
          ) : (
            <Section>
              <H2>
                {query.trim()
                  ? `Aucun résultat pour « ${query.trim()} »`
                  : !pref.city.startsWith("Paris") && !live
                    ? "Pas encore de coach dans ce secteur"
                    : "Aucun coach pour ces critères"}
              </H2>
              <P muted style={{ marginVertical: 16 }}>
                Gardez vos préférences et explorez une autre possibilité.
              </P>
              {query.trim() ? (
                <Button light onPress={() => setQuery("")}>
                  Effacer le texte recherché
                </Button>
              ) : null}
              {dateExplicit &&
                Array.from({ length: 7 }, (_, i) => addDays(day, i + 1))
                  .map((d) => {
                    const match = coaches.find(
                      (c) =>
                        (format === "Visio" ||
                          (c.dist !== null && c.dist <= distance)) &&
                        discoveryMatch(store, c, {
                          ...discoveryFilter,
                          day: d,
                          flexible: false,
                        }),
                    );
                    return match ? (
                      <Setting
                        key={d}
                        title={dayLabel(d)}
                        description={`${match.name} · autre date, mêmes critères`}
                        onPress={() => {
                          setDay(d);
                          setDateExplicit(true);
                        }}
                      />
                    ) : null;
                  })
                  .filter(Boolean)
                  .slice(0, 2)}
              {hour && (
                <Button light onPress={() => setHour("")}>
                  Voir les autres heures de cette journée
                </Button>
              )}
              {!pref.city.startsWith("Paris") && (
                <Button light onPress={() => setFormat("Visio")}>
                  Chercher en visio
                </Button>
              )}
              {!query.trim() && (
                <>
                  <TextButton onPress={() => setModal("date")}>
                    Choisir une autre date
                  </TextButton>
                  <TextButton onPress={() => setModal("filters")}>
                    Ajuster mes filtres
                  </TextButton>
                  <TextButton onPress={() => go("new-alert")}>
                    Me prévenir d’une disponibilité
                  </TextButton>
                </>
              )}
              <TextButton onPress={resetFilters}>
                Réinitialiser les filtres
              </TextButton>
            </Section>
          )}
          <P
            small
            muted
            style={{
              textAlign: "center",
              paddingHorizontal: 24,
              paddingTop: 5,
              paddingBottom: 60,
              fontSize: 12,
            }}
          >
            Des coachs indépendants. Du temps pour vous.{"\n\n"}
            {!live && "Démo · profils et créneaux fictifs"}
          </P>
        </View>
      </>
    );
  if (screen === "profile" && coach) {
    const bookingPanel = (
      <>
        <H2 style={{ marginTop: 24 }}>Votre accompagnement</H2>
        <OptionsRail wrap={webWide} style={{ paddingVertical: 20 }}>
          {offers.map((o) => (
            <Chip
              key={o.id}
              active={offer?.id === o.id}
              onPress={() => setOfferId(o.id)}
            >
              {o.name} ·{" "}
              {offerDisplayPrice(store, coach, o, format).variablePrice
                ? "dès "
                : ""}
              {euro(offerDisplayPrice(store, coach, o, format).price)}
            </Chip>
          ))}
        </OptionsRail>
        {(store.groups ?? [])
          .filter(
            (g) =>
              g.offer.coach === coach.id &&
              !g.cancelled &&
              instant(g.day, g.time) > now(),
          )
          .map((g) => (
            <Setting
              key={g.id}
              title={g.offer.name}
              description={`${dayLabel(g.day, true)} · ${g.time} · ${remaining(g.offer, g.day, g.time, store)} places restantes · ${euro(g.offer.price)}/pers.`}
              onPress={() => go("group-details-native", g.id)}
            />
          ))}
        <H2>Votre prochain moment</H2>
        {(hour || period === "evening") && (
          <TextButton
            onPress={() => {
              setHour("");
              setPeriod("all");
            }}
          >
            Voir toutes les heures de cette journée
          </TextButton>
        )}
        <View style={{ marginTop: 22 }}>{dateStrip()}</View>
        <P small muted style={{ marginTop: 16, marginBottom: 10 }}>
          {dayLabel(day)} · {offer?.duration ?? 60} min · Heure de Paris
        </P>
        {slots(coach, offer)}
      </>
    );
    content = (
      <>
        <Photo
          uri={coach.photoUri}
          index={coach.photo}
          height={webWide ? 240 : pageWidth / 1.5}
          label={`Portrait de ${coach.name}`}
        />
        <Section style={styles.sheet}>
          <Row between>
            {coach.verified ? (
              <Row style={styles.badge}>
                <Icon name="shield" size={17} />
                <P small bold>
                  Profil vérifié
                </P>
              </Row>
            ) : (
              <P small muted>
                {live ? "Vérification en attente" : "Profil de démonstration"}
              </P>
            )}
            {coach.rating && (
              <TextButton onPress={() => go("reviews-native", coach.id)}>
                ★ {coach.rating} · {coach.reviews} avis
              </TextButton>
            )}
          </Row>
          <H1 style={{ marginTop: 16, marginBottom: 6 }}>{coach.name}</H1>
          <P muted>
            {coach.sport} · {coach.area}
          </P>
          {offer &&
            (() => {
              const matching = available(coach, offer)[0];
              const alternative =
                !matching &&
                Array.from(
                  { length: Math.min(14, configFor(store, coach.id).horizon) },
                  (_, i) => addDays(day, i),
                )
                  .flatMap((d) =>
                    market
                      .times(coach, d, offer)
                      .filter((time) => locationAt(coach, offer, d, time))
                      .map((time) => ({ d, time })),
                  )
                  .find((x) => x.d !== day || x.time !== hour);
              const next = matching ? { d: day, time: matching } : alternative;
              return (
                <>
                  {!matching && (
                    <P small muted style={{ marginTop: 16 }}>
                      Aucun créneau pour votre recherche : {dayLabel(day, true)}
                      {hour
                        ? ` à ${hour}`
                        : period === "evening"
                          ? " en soirée"
                          : ""}
                      .
                    </P>
                  )}
                  {next && (
                    <Setting
                      title={`${matching ? "Votre prochain créneau" : "Autre disponibilité"} · ${dayLabel(next.d, true)} à ${next.time}`}
                      description={`${offer.name} · ${offerDisplayPrice(store, coach, offer, format).variablePrice ? "dès " : ""}${euro(offerDisplayPrice(store, coach, offer, format).price)}${offer.kind === "Groupe" ? " / personne" : ""}`}
                      onPress={() =>
                        chooseTime(coach, next.time, offer, next.d)
                      }
                    />
                  )}
                </>
              );
            })()}
          <Row wrap>
            <TextButton onPress={() => run(shareCoach)}>
              Partager ce profil
            </TextButton>
            <TextButton
              onPress={() => {
                setComparison((xs) =>
                  xs.includes(coach.id)
                    ? xs.filter((id) => id !== coach.id)
                    : [...xs.slice(-1), coach.id],
                );
                setNotice(
                  comparison.includes(coach.id)
                    ? "Coach retiré de la comparaison."
                    : "Coach ajouté. Retrouvez la comparaison dans Explorer.",
                );
              }}
            >
              {comparison.includes(coach.id)
                ? "Retirer de la comparaison"
                : "Comparer ce coach"}
            </TextButton>
          </Row>
          {!!coach.quote && (
            <H2 style={{ fontSize: 22, marginTop: 22, marginBottom: 12 }}>
              « {coach.quote} »
            </H2>
          )}
          <Row wrap>
            {coach.tags.map((tag) => (
              <View style={styles.badge} key={tag}>
                <P small bold>
                  {tag}
                </P>
              </View>
            ))}
          </Row>
          <Row between style={{ marginVertical: 24 }}>
            {
              <>
                <View>
                  <H2 heading={false}>{coach.years} ans</H2>
                  <P small muted>
                    d’expérience
                  </P>
                </View>
                <View>
                  <H2 heading={false}>{coach.sessions}</H2>
                  <P small muted>
                    séances réalisées
                  </P>
                </View>
              </>
            }
            <View>
              <H2 heading={false}>{`${offer && offerDisplayPrice(store, coach, offer, format).variablePrice ? "Dès " : ""}${euro(offer ? offerDisplayPrice(store, coach, offer, format).price : coach.price)}`}</H2>
              <P small muted>
                les {offer?.duration ?? 60} minutes
              </P>
            </View>
          </Row>
          <Note>
            <Row>
              <Icon name="check" />
              <P style={{ fontSize: 14, flex: 1 }}>
                {offer?.level || "Votre objectif, votre rythme."}
                {"\n"}Consultez l’approche du coach avant votre séance.
              </P>
            </Row>
          </Note>
          {!webWide && bookingPanel}
          <Rule />
          <H2 style={{ marginBottom: 14 }}>Faire connaissance</H2>
          <P>{coach.bio || "Ce coach complète sa présentation."}</P>
          {!!coach.method && (
            <>
              <H2 style={{ fontSize: 18, marginTop: 22, marginBottom: 10 }}>
                Une séance avec {coach.name.split(" ")[0]}
              </H2>
              <P muted>{coach.method}</P>
            </>
          )}
          <Rule />
          <H2 style={{ marginBottom: 14 }}>Où on se retrouve</H2>
          {coach.formats.map((key) => (
            <View key={key} style={{ marginBottom: 18 }}>
              <P bold>{locationLabel(store, coach, key)}</P>
              <P small muted>
                {coachLocations(store, coach)[key]?.type ?? key} ·{" "}
                {locationDescription(store, coach, key)}
              </P>
            </View>
          ))}
          {
            <>
              <Rule />
              <H2 style={{ marginBottom: 14 }}>Entre de bonnes mains</H2>
              <Row>
                <Icon name="shield" />
                <View style={{ flex: 1 }}>
                  <P bold>
                    {coach.verified
                      ? "Identité et justificatifs vérifiés"
                      : "Qualifications déclarées par le coach"}
                  </P>
                  <P small muted>
                    {coach.cert}
                  </P>
                </View>
              </Row>
              {approvedPractices(configFor(store, coach.id).dossier, today())
                .length > 0 && (
                <P small muted style={{ marginTop: 16 }}>
                  Pratiques vérifiées :{" "}
                  {approvedPractices(
                    configFor(store, coach.id).dossier,
                    today(),
                  ).join(" · ")}
                  .
                </P>
              )}
              <P small muted style={{ marginTop: 16 }}>
                Langues : {coach.langs}
              </P>
              <P small muted style={{ marginTop: 16 }}>
                {live
                  ? coach.verified
                    ? "Le dossier de ce coach a été validé par l’équipe Partant."
                    : "La vérification du dossier n’est pas encore validée."
                  : "Les vérifications et avis de ce prototype sont fictifs."}
              </P>
            </>
          }
          <Rule />
          <H2 style={{ marginBottom: 14 }}>Réserver l’esprit libre</H2>
          <P muted>
            Annulation gratuite jusqu’à {configFor(store, coach.id).cancelHours}{" "}
            h avant la séance.
          </P>
        </Section>
      </>
    );
    sticky = (
      <Row style={styles.sticky}>
        <View>
          <P bold style={{ fontSize: 22 }}>
            {`${offer && offerDisplayPrice(store, coach, offer, format).variablePrice ? "Dès " : ""}${euro(offer ? offerDisplayPrice(store, coach, offer, format).price : coach.price)}`}
          </P>
          <P small muted>
            {offer?.kind === "Groupe"
              ? "par personne"
              : offer?.kind === "Duo"
                ? "pour deux personnes"
                : "la séance"}
          </P>
        </View>
        <Button
          style={{ flex: 1 }}
          onPress={() => {
            const next = available(coach, offer)[0];
            if (next) chooseTime(coach, next, offer);
            else setModal("date");
          }}
        >
          Choisir mon créneau
        </Button>
      </Row>
    );
    if (webWide) {
      content = (
        <View
          style={{ flexDirection: "row", alignItems: "flex-start", gap: 28 }}
          testID="desktop-profile-layout"
        >
          <View style={{ flex: 1, minWidth: 0 }}>{content}</View>
          <View
            style={{
              width: width < 1280 ? 300 : 360,
              padding: 20,
              backgroundColor: "#f5f5f3",
              borderRadius: 24,
              margin: 16,
              marginLeft: 0,
            }}
          >
            <H2>
              {`${offer && offerDisplayPrice(store, coach, offer, format).variablePrice ? "Dès " : ""}${euro(offer ? offerDisplayPrice(store, coach, offer, format).price : coach.price)}`}{" "}
              <P small>
                /{" "}
                {offer?.kind === "Groupe"
                  ? "personne"
                  : offer?.kind === "Duo"
                    ? "2 personnes"
                    : `${offer?.duration ?? 60} min`}
              </P>
            </H2>
            <P small muted>
              {[
                ...new Set(
                  coach.formats.map((f) => locationLabel(store, coach, f)),
                ),
              ].join(" · ")}
            </P>
            {bookingPanel}
            {sticky}
          </View>
        </View>
      );
      sticky = null;
    }
  }
  if (screen === "setup" && draft && coach) {
    content = (
      <Section>
        <Eyebrow>01 — VOTRE SÉANCE</Eyebrow>
        <H1 style={{ marginTop: 12, marginBottom: 24 }}>
          Un moment pour vous.
        </H1>
        {summary(draft)}
        <H2 style={{ marginTop: 24, marginBottom: 14 }}>
          Votre accompagnement
        </H2>
        <Setting
          title={draft.serviceName}
          description={`${draft.kind} · ${draft.duration} min · ${euro(draft.price)}`}
          onPress={() => setEditBookingOffer(!editBookingOffer)}
          right={<P small>Modifier</P>}
        />
        {editBookingOffer &&
          offers.map((o) => (
            <Choice
              key={o.id}
              active={draft.offerId === o.id}
              title={o.name}
              description={`${o.kind} · ${o.duration} minutes`}
              price={`${offerDisplayPrice(store, coach!, o).variablePrice ? "Dès " : ""}${euro(offerDisplayPrice(store, coach!, o).price)}`}
              onPress={() => chooseOffer(o)}
            />
          ))}
        <Setting
          title={draft.time ? dayLabel(draft.day) : "Choisir un créneau"}
          description={`${draft.time ? draft.time + " – " + endTime(draft.time, draft.duration) : "La durée a changé : choisissez votre heure"} · ${draft.duration} min`}
          icon="calendar"
          onPress={() => setModal("booking-date")}
        />
        <H2 style={{ marginTop: 24, marginBottom: 14 }}>Où on se retrouve ?</H2>
        {draft.kind === "Groupe" && <Note>{draft.address}</Note>}
        {(draft.kind === "Groupe"
          ? []
          : formatsAt(store, coach, offer, draft.day, draft.time)
        ).map((f) => (
          <Choice
            key={f}
            active={draft.format === f}
            title={locationLabel(store, coach, f)}
            description={`${coachLocations(store, coach)[f]?.type ?? f} · ${locationDescription(store, coach, f)}`}
            onPress={() => {
              const cfg = configFor(store, draft.coach);
              setDraft({
                ...draft,
                format: f,
                address: offerAddress(store, coach, f),
                locationName: locationLabel(store, coach, f),
                locationInstructions:
                  coachLocations(store, coach)[f]?.instructions ?? "",
                price: offer
                  ? quotePrice(store, { ...draft, format: f }, offer)
                  : draft.price,
              });
            }}
          />
        ))}
        {draft.format === "Domicile" && (
          <AddressPicker
            label={
              live ? "Adresse du rendez-vous" : "Adresse fictive du rendez-vous"
            }
            value={draft.address}
            error={
              addressAttempts && !draft.address.trim()
                ? "Indiquez l’adresse du rendez-vous."
                : undefined
            }
            focusRequest={
              addressAttempts && !draft.address.trim() ? addressAttempts : 0
            }
            onChange={(address) => setDraft({ ...draft, address })}
            onSelect={(point) => setDraft({ ...draft, address: point.label })}
          />
        )}{" "}
        {draft.kind === "Groupe" && (
          <Select
            label="Nombre de participants"
            value={String(draft.seats)}
            items={Array.from(
              {
                length: offer
                  ? remaining(offer, draft.day, draft.time, store)
                  : 1,
              },
              (_, i) => String(i + 1),
            )}
            onChange={(s) =>
              setDraft({
                ...draft,
                seats: Number(s),
                price:
                  ((store.groups ?? []).find(
                    (g) =>
                      g.offer.id === draft.offerId &&
                      g.day === draft.day &&
                      g.time === draft.time,
                  )?.offer.price ??
                    offer?.price ??
                    0) * Number(s),
              })
            }
          />
        )}
        <View style={{ marginTop: 24 }}>
          <Field
            label="Votre objectif pour cette séance (facultatif)"
            value={draft.goal}
            onChange={(goal) => setDraft({ ...draft, goal })}
            multiline
          />
        </View>
        <P small muted>
          Quelques mots suffisent. Évitez les informations médicales ou
          sensibles.
        </P>
        <Note style={{ marginTop: 24 }}>{cancellationSummary(draft)}</Note>
      </Section>
    );
    sticky = (
      <Row style={styles.sticky}>
        <View>
          <P bold style={{ fontSize: 22 }}>
            {euro(draft.price)}
          </P>
          <P small muted>
            Prix total{draft.kind === "Duo" ? " pour deux" : ""}
          </P>
        </View>
        <Button
          icon="arrow"
          style={{ flex: 1 }}
          disabled={!draft.time || busy}
          onPress={() => {
            if (draft.format === "Domicile" && !draft.address.trim()) {
              setAddressAttempts((n) => n + 1);
              return;
            }
            run(toCheckout);
          }}
        >
          Continuer
        </Button>
      </Row>
    );
  }
  if (screen === "checkout" && draft) {
    const confirmationAction = (
      <View style={{ gap: 12 }}>
        <P small accessibilityLiveRegion="polite">
          {cancellationSummary(draft)}
        </P>
        <Button
          icon="shield"
          disabled={busy}
          onPress={() => (live ? run(finish) : run(startAttempt))}
        >
          {live
            ? "Confirmer ma réservation de test"
            : `Réserver · ${euro(draft.price)}`}
        </Button>
      </View>
    );
    content = (
      <Section>
        <Eyebrow>02 — CONFIRMATION & PAIEMENT</Eyebrow>
        <H1 style={{ marginTop: 12, marginBottom: 24 }}>
          Vous y êtes presque.
        </H1>
        <View
          style={{
            flexDirection: webWide ? "row" : "column",
            gap: webWide ? 40 : 0,
          }}
        >
          <View style={{ flex: webWide ? 1 : undefined }}>
            {summary(draft)}
            <Rule />
            <Row>
              <Icon name="calendar" />
              <P>
                {dayLabel(draft.day)}
                {"\n"}
                {draft.time} – {endTime(draft.time, draft.duration)}
              </P>
            </Row>
            <Row style={{ marginTop: 16 }}>
              <Icon name="pin" />
              <View style={{ flex: 1 }}>
                <P bold>{draft.locationName}</P>
                <P>{draft.address}</P>
                {!!draft.locationInstructions && (
                  <P small muted>
                    {draft.locationInstructions}
                  </P>
                )}
              </View>
            </Row>
            <View style={{ gap: 12, marginVertical: 24 }}>
              <Row between>
                <P>{draft.serviceName}</P>
                <P bold>{euro(draft.price)}</P>
              </Row>
              <Row between>
                <P>Frais de réservation</P>
                <P bold>0 €</P>
              </Row>
              <Row
                between
                style={{
                  borderTopWidth: 1,
                  borderColor: "#ddd",
                  paddingTop: 16,
                }}
              >
                <H2>Total à payer</H2>
                <H2>{euro(draft.price)}</H2>
              </Row>
            </View>
          </View>
          <View
            style={
              webWide
                ? {
                    width: 380,
                    padding: 24,
                    borderRadius: 24,
                    backgroundColor: "#f6f6f4",
                    alignSelf: "flex-start",
                  }
                : undefined
            }
          >
            <H2 style={{ marginBottom: 14 }}>Votre moyen de paiement</H2>
            {live ? (
              <Choice
                title="Réservation de développement"
                description="Aucun paiement n’est encaissé"
                active
                onPress={() => {}}
              />
            ) : (
              <>
                {["Apple Pay", "Carte bancaire"].map((method) => (
                  <Choice
                    key={method}
                    title={method}
                    description={
                      method === "Apple Pay"
                        ? "Simulation en un geste"
                        : "Carte de démonstration · •••• 4242"
                    }
                    active={paymentMethod === method}
                    onPress={() => setPaymentMethod(method)}
                  />
                ))}
              </>
            )}
            <Note style={{ marginTop: 24 }}>
              {live
                ? "Cette version de test n’effectue aucun paiement."
                : "Paiement simulé : aucun débit ne sera effectué."}
            </Note>
            {webWide && (
              <View style={{ marginTop: 24 }}>{confirmationAction}</View>
            )}
          </View>
        </View>
      </Section>
    );
    sticky = webWide ? null : (
      <View
        style={[
          styles.sticky,
          { flexDirection: "column", alignItems: "stretch" },
        ]}
      >
        {confirmationAction}
      </View>
    );
  }
  if (screen === "payment" && draft) {
    const attempt = store.attempts?.find((p) => p.id === attemptId),
      status = attempt?.status ?? "expired";
    content = (
      <Section>
        <Eyebrow>
          {status === "pending"
            ? "EN ATTENTE DE CONFIRMATION"
            : "AUCUN DÉBIT EFFECTUÉ"}
        </Eyebrow>
        <H1 style={{ marginVertical: 20 }}>
          {
            {
              pending: "Un dernier geste.",
              refused: "Paiement refusé.",
              interrupted: "Paiement interrompu.",
              expired: "Votre tentative a expiré.",
              success: "Vous êtes partant.",
            }[status]
          }
        </H1>
        {summary(draft)}
        <Note style={{ marginVertical: 24 }}>
          <P bold>
            {dayLabel(draft.day)} · {draft.time}
          </P>
          <P>
            {draft.seats} participant(s) · {euro(draft.price)} au total
          </P>
        </Note>
        <Note>
          {status === "pending"
            ? "Votre séance est confirmée uniquement après validation. Le créneau reste disponible pour les autres utilisateurs."
            : "Aucune réservation n’a été créée. Votre sélection est conservée pour une nouvelle tentative."}
        </Note>
        {status === "pending" ? (
          <>
            <Button
              style={{ marginTop: 20 }}
              disabled={busy}
              onPress={() => run(finish)}
            >
              Valider le paiement simulé
            </Button>
            <TextButton
              onPress={() =>
                run(() => {
                  setStore(W.paymentResult(store, attemptId, "interrupted"));
                })
              }
            >
              Interrompre et revenir plus tard
            </TextButton>
            {store.testMode && (
              <Button
                light
                onPress={() =>
                  run(() => {
                    setStore(W.paymentResult(store, attemptId, "refused"));
                  })
                }
              >
                Tester un refus bancaire
              </Button>
            )}
          </>
        ) : (
          <Button style={{ marginTop: 20 }} onPress={() => run(startAttempt)}>
            Réessayer avec ma sélection
          </Button>
        )}
        <TextButton onPress={() => go("checkout")}>
          Revoir le récapitulatif
        </TextButton>
        <P small muted>
          Aucun service bancaire connecté. Ne saisissez aucune donnée bancaire
          réelle.
        </P>
      </Section>
    );
  }
  if (screen === "confirmation") {
    const b = booked ?? draft;
    content = (
      <Section>
        <View style={{ alignItems: "center" }}>
          <View
            style={{
              height: 76,
              width: 76,
              borderRadius: 38,
              backgroundColor: t.ink,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 18,
              marginBottom: 22,
            }}
          >
            <Icon name="check" color="#fff" size={34} />
          </View>
          <Eyebrow>C’EST DANS L’AGENDA.</Eyebrow>
          <H1 style={{ textAlign: "center", marginVertical: 12 }}>
            Vous êtes partant.
          </H1>
          <P muted style={{ textAlign: "center", marginTop: 12 }}>
            {coaches.find((c) => c.id === b?.coach)?.name.split(" ")[0] ??
              "Votre coach"}{" "}
            vous attend.{"\n"}Votre séance est confirmée.
          </P>
        </View>
        {b && (
          <View
            style={{
              backgroundColor: t.fog,
              padding: 22,
              borderRadius: 14,
              marginVertical: 24,
            }}
          >
            <Eyebrow>VOTRE SÉANCE</Eyebrow>
            <P
              bold
              style={{
                fontSize: 30,
                lineHeight: 36,
                letterSpacing: -1,
                marginVertical: 10,
              }}
            >
              {dayLabel(b.day, true)} · {b.time}
            </P>
            {summary(b)}
            <Rule />
            <P>{b.address}</P>
          </View>
        )}
        <Button onPress={() => go("bookingDetail")}>Voir ma séance</Button>
        {b && (
          <>
            <Button
              light
              style={{ marginTop: 10 }}
              onPress={() =>
                run(() =>
                  exportFile(
                    `partant-${b.id}.ics`,
                    W.sessionICS(
                      b,
                      coaches.find((c) => c.id === b.coach)?.name ??
                        "Mon coach",
                    ),
                    "text/calendar",
                  ),
                )
              }
            >
              Ajouter au calendrier
            </Button>
            <TextButton onPress={() => favorite(b.coach)}>
              {store.favorites.includes(b.coach)
                ? "Coach dans vos favoris"
                : `Garder ${coaches.find((c) => c.id === b.coach)?.name.split(" ")[0]} dans mes favoris`}
            </TextButton>
          </>
        )}
        <TextButton onPress={() => go("bookings")}>
          Retrouver mes séances
        </TextButton>
        <P small muted style={{ marginTop: 24, textAlign: "center" }}>
          {live
            ? "Réservation enregistrée · aucun paiement encaissé"
            : "Confirmation de démonstration · aucun débit réel"}
        </P>
      </Section>
    );
  }
  if (screen === "favorites")
    content = (
      <>
        <Section>
          <Wordmark />
          <H1 style={{ marginTop: 26, marginBottom: 8 }}>
            Les bons liens{"\n"}se gardent.
          </H1>
          <P muted>Vos coachs, leurs prochains créneaux.</P>
        </Section>
        {coaches.some((c) => store.favorites.includes(c.id))
          ? coaches
              .filter((c) => store.favorites.includes(c.id))
              .map((c) => {
                const next = unrestrictedMatch(c),
                  d = next?.day ?? today(),
                  times = next?.times ?? [];
                return (
                  <View key={c.id} style={styles.card}>
                    <Row>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Voir le profil de ${c.name}`}
                        onPress={() => reopenCoach(c)}
                      >
                        <Photo
                          uri={c.photoUri}
                          index={c.photo}
                          height={72}
                          style={{ width: 95, borderRadius: 8 }}
                        />
                      </Pressable>
                      <View style={{ flex: 1 }}>
                        <H2 style={{ fontSize: 17 }}>{c.name}</H2>
                        <P small muted>
                          {c.sport}
                        </P>
                        <P small>
                          {c.rating ? `★ ${c.rating} · ` : ""}
                          {next
                            ? `${next.variablePrice ? "Dès " : ""}${euro(next.price)}${next.offer.kind === "Groupe" ? " / personne" : next.offer.kind === "Duo" ? " pour 2" : ""}`
                            : "Voir les offres"}
                        </P>
                      </View>
                      <IconButton
                        name="heart"
                        filled
                        label={`Retirer ${c.name} des favoris`}
                        onPress={() => favorite(c.id)}
                      />
                    </Row>
                    <P small muted style={{ marginTop: 16, marginBottom: 8 }}>
                      {times.length
                        ? dayLabel(d, true)
                        : "Aucun créneau pour le moment"}
                    </P>
                    <Row wrap>
                      {times.slice(0, 3).map((time) => (
                        <Chip
                          key={time}
                          onPress={() => {
                            setDay(d);
                            chooseTime(c, time, next?.offer, d, next?.format);
                          }}
                        >
                          {time}
                        </Chip>
                      ))}
                    </Row>
                  </View>
                );
              })
          : empty(
              "Votre équipe commence ici",
              "Un coach vous plaît ? Touchez le cœur pour le retrouver ici, avec ses prochaines disponibilités.",
            )}
      </>
    );
  if (screen === "bookings") {
    const mine = store.bookings
      .filter((b) => b.clientId === store.account?.id)
      .filter((b) =>
        bookingTab === "upcoming"
          ? b.status === "confirmed" && instant(b.day, b.time) > now()
          : b.status !== "confirmed" || instant(b.day, b.time) <= now(),
      );
    content = (
      <Section>
        <Wordmark />
        <H1 style={{ marginTop: 28, marginBottom: 12 }}>
          Vos rendez-vous{"\n"}avec vous-même.
        </H1>
        <P muted>On garde le rythme.</P>
        <Row style={{ marginVertical: 24 }}>
          <Chip
            active={bookingTab === "upcoming"}
            onPress={() => setBookingTab("upcoming")}
          >
            À venir
          </Chip>
          <Chip
            active={bookingTab === "past"}
            onPress={() => setBookingTab("past")}
          >
            Passées
          </Chip>
        </Row>
        {mine.length
          ? mine.map((b) => (
              <Pressable
                accessibilityRole="button"
                key={b.id}
                onPress={() => {
                  setSelectedBooking(b.id);
                  go("bookingDetail");
                }}
                style={{
                  backgroundColor: t.fog,
                  borderRadius: 12,
                  padding: 18,
                  marginBottom: 16,
                }}
              >
                <Row between>
                  <P small bold>
                    {dayLabel(b.day, true)} · {b.time}
                  </P>
                  <P small>
                    {b.status === "cancelled"
                      ? "Annulée"
                      : b.status === "completed"
                        ? "Terminée"
                        : "Confirmée"}
                  </P>
                </Row>
                <View style={{ marginVertical: 16 }}>{summary(b)}</View>
                <Row between>
                  <P small muted>
                    {b.locationName ??
                      locationLabel(
                        store,
                        coaches.find((c) => c.id === b.coach)!,
                        b.format,
                      )}{" "}
                    · {b.duration} min
                  </P>
                  <P bold>{euro(b.price)}</P>
                </Row>
              </Pressable>
            ))
          : empty(
              "Votre prochain moment vous attend.",
              "Trouvez un coach qui vous correspond et réservez votre séance.",
            )}
      </Section>
    );
  }
  if (screen === "bookingDetail" && booked) {
    const b = booked;
    content = (
      <Section>
        <Eyebrow>
          {b.status === "cancelled"
            ? "SÉANCE ANNULÉE"
            : "VOTRE PROCHAIN RENDEZ-VOUS"}
        </Eyebrow>
        <H1 style={{ marginTop: 12, marginBottom: 24 }}>
          {dayLabel(b.day, true)}
          {"\n"}à {b.time}.
        </H1>
        {summary(b)}
        <Rule />
        <Setting
          title="Date & heure"
          description={`${dayLabel(b.day)} · ${b.time} – ${endTime(b.time, b.duration)}`}
          icon="calendar"
          onPress={() =>
            b.kind === "Groupe" && b.clientId === store.account?.id
              ? go("transfer-native")
              : setModal(
                  b.clientId === store.account?.id
                    ? "change-booking"
                    : "booking-info",
                )
          }
        />
        <Setting
          title="Lieu de rendez-vous"
          description={[b.locationName, b.address, b.locationInstructions]
            .filter(Boolean)
            .join(" · ")}
          icon="pin"
          onPress={() => setModal("address")}
        />
        <Setting
          title="Votre séance"
          description={`${b.serviceName} · ${b.seats} participant(s)`}
          icon="strength"
          onPress={() => setModal("booking-info")}
        />
        <P style={{ marginTop: 24 }}>
          Votre objectif : {b.goal || "À préciser avec votre coach"}
        </P>
        <Row between style={{ marginVertical: 24 }}>
          <P>Total de la séance</P>
          <P bold>{euro(b.price)}</P>
        </Row>
        <Button icon="message" onPress={() => go("chat")}>
          {b.clientId !== store.account?.id
            ? "Contacter le participant"
            : "Contacter mon coach"}
        </Button>
        <TextButton
          onPress={() => {
            if (store.account?.role === "client") {
              go("repeat-native");
              return;
            }
            const c = coaches.find((c) => c.id === b.coach);
            if (c) {
              setDay(addDays(today(), 1));
              openProfile(c);
            }
          }}
        >
          {store.account?.role === "coach"
            ? "Voir le profil public"
            : "Réserver à nouveau"}
        </TextButton>
        {b.status === "confirmed" && b.clientId === store.account?.id && (
          <>
            <TextButton
              onPress={() =>
                b.kind === "Groupe"
                  ? go("transfer-native")
                  : setModal("change-booking")
              }
            >
              Modifier ma séance
            </TextButton>
            <TextButton muted onPress={() => setModal("cancel")}>
              Annuler ma séance
            </TextButton>
          </>
        )}
        <P small muted style={{ marginTop: 24 }}>
          Annulation gratuite jusqu’à {b.cancelHours ?? 24} h avant.{" "}
          {"Paiement et remboursement simulés."}
        </P>
      </Section>
    );
  }
  if (screen === "account")
    content = (
      <Section>
        <Wordmark />
        <H1 style={{ marginTop: 28, marginBottom: 18 }}>
          Bonjour, {store.account?.name.split(" ")[0] || "Invité"}.
        </H1>
        <P muted>Vos envies évoluent. Partant aussi.</P>
        <Eyebrow style={{ marginTop: 28, marginBottom: 6 }}>
          MES ÉCHANGES
        </Eyebrow>
        <Setting
          title="Mes messages"
          icon="message"
          description={
            unreadMessages
              ? `${unreadMessages} non lu${unreadMessages > 1 ? "s" : ""}`
              : undefined
          }
          onPress={() => go("messages")}
        />
        <Setting
          title="Mes notifications"
          icon="bell"
          description={
            unread ? `${unread} nouvelle${unread > 1 ? "s" : ""}` : undefined
          }
          onPress={() => go("notifications")}
        />
        <Eyebrow style={{ marginTop: 28, marginBottom: 6 }}>
          MES PRÉFÉRENCES
        </Eyebrow>
        <View
          style={{
            borderRadius: 16,
            backgroundColor: t.fog,
            padding: 20,
            marginTop: 24,
            marginBottom: 12,
          }}
        >
          <Eyebrow>VOTRE POINT DE DÉPART</Eyebrow>
          <H2 style={{ fontSize: 18, marginVertical: 12 }}>{pref.goal}</H2>
          <P style={{ fontSize: 14, color: t.muted }}>
            {pref.sport === "Tout" ? "Toutes les pratiques" : pref.sport} ·{" "}
            {pref.city}
            {"\n"}Jusqu’à {pref.budget} € · {pref.distance} km
          </P>
          <TextButton
            style={{ alignItems: "flex-start", marginTop: 10 }}
            onPress={() => {
              setStep(0);
              go("onboarding");
            }}
          >
            Ajuster mes préférences
          </TextButton>
        </View>
        {
          <Setting
            title="Mes alertes de disponibilité"
            icon="calendar"
            description="Les créneaux que vous souhaitez retrouver"
            onPress={() => go("alerts-native")}
          />
        }
        <Setting
          title="Compte & notifications"
          icon="user"
          description="Coordonnées et préférences de notification"
          onPress={() => go("account-native")}
        />
        <Eyebrow style={{ marginTop: 28, marginBottom: 6 }}>
          AIDE & CONFIANCE
        </Eyebrow>
        <Setting
          title="Aide & mes demandes"
          icon="message"
          description="Une question, un imprévu ou une annulation"
          onPress={() => go("support-native")}
        />
        <Setting
          title="Confidentialité"
          icon="shield"
          description="Mes données et mes choix"
          onPress={() => go("privacy-native")}
        />
        <Setting
          title="Confiance & sécurité"
          icon="shield"
          onPress={() => setModal("trust")}
        />
        <Rule />
        {live ? (
          <Setting
            title="Devenir coach"
            icon="user"
            description="Préparer votre activité professionnelle"
            onPress={() => go("become-coach")}
          />
        ) : (
          <Setting
            title="Passer côté coach"
            icon="user"
            description="Accéder à votre activité professionnelle"
            onPress={() => {
              setRole("coach");
              setEmail(live ? "" : "thomas@example.test");
              setSignup(false);
              go("login");
            }}
          />
        )}
        <TextButton
          onPress={() =>
            run(async () => {
              await market.signOut();
              go("welcome");
            })
          }
        >
          {store.account ? "Me déconnecter" : "Me connecter"}
        </TextButton>
        <TextButton
          muted
          onPress={() => (live ? setModal("about") : go("tools"))}
        >
          {live ? "À propos de Partant" : "À propos de ce prototype"}
        </TextButton>
      </Section>
    );
  if (!store.account && ["account", "favorites", "bookings"].includes(screen))
    content = (
      <Section>
        <Eyebrow>PARTANT, À VOTRE RYTHME</Eyebrow>
        <H1 style={{ marginTop: 20 }}>
          {screen === "favorites"
            ? "Gardez vos coachs favoris."
            : screen === "bookings"
              ? "Vos prochaines séances commencent ici."
              : "Un compte pour passer à l’action."}
        </H1>
        <P muted style={{ marginVertical: 20 }}>
          Explorez les coachs et leurs disponibilités librement. Connectez-vous
          pour réserver et retrouver vos échanges.
        </P>
        <Button onPress={() => requestAuth(screen)}>Me connecter</Button>
        <TextButton
          onPress={() => {
            requestAuth(screen);
            setSignup(true);
          }}
        >
          Créer mon compte
        </TextButton>
        <TextButton muted onPress={() => go("explore")}>
          Continuer à explorer
        </TextButton>
      </Section>
    );
  if (screen === "become-coach")
    content = (
      <Section>
        <Eyebrow>VOTRE FUTURE ACTIVITÉ</Eyebrow>
        <H1 style={{ marginTop: 20 }}>Accompagnez les prochains partants.</H1>
        <P muted style={{ marginVertical: 20 }}>
          Votre compte client reste actif. Préparez votre passage professionnel
          avec l’équipe Partant, sans perdre vos séances.
        </P>
        <View style={{ marginVertical: 12 }}>
          <H2>Votre pratique et votre approche</H2>
          <P muted>
            Les disciplines que vous enseignez et les personnes que vous
            accompagnez.
          </P>
        </View>
        <View style={{ marginVertical: 12 }}>
          <H2>Vos qualifications</H2>
          <P muted>
            Un dossier à vérifier avant la publication de votre profil.
          </P>
        </View>
        <View style={{ marginVertical: 12 }}>
          <H2>Vos offres et vos disponibilités</H2>
          <P muted>Vous choisissez vos tarifs, vos lieux et vos horaires.</P>
        </View>
        <P muted style={{ marginVertical: 20 }}>
          Indiquez vos disciplines, votre secteur et votre expérience. L’équipe
          vous répondra dans « Aide & mes demandes ».
        </P>
        <Field
          label="Votre projet de coaching"
          value={coachApplication}
          onChange={setCoachApplication}
        />
        <Button
          disabled={busy || market.pending > 0}
          onPress={() =>
            run(async () => {
              if (coachApplication.trim().length < 20)
                throw Error(
                  "Décrivez votre projet en quelques mots (20 caractères minimum).",
                );
              await market.submitCoachApplication(coachApplication.trim());
              setCoachApplication("");
              setNotice(
                "Votre demande est enregistrée. Retrouvez son suivi ici.",
              );
              go("support-native");
            })
          }
        >
          Envoyer ma demande
        </Button>
        <P small muted style={{ marginTop: 16 }}>
          L’envoi ne change pas votre rôle et ne publie aucun profil.
        </P>
      </Section>
    );
  if (
    screen === "become-coach" &&
    W.coachApplicationTicket(store)?.status === "open"
  ) {
    content = (
      <Section>
        <H1>Votre candidature est en cours.</H1>
        <P muted style={{ marginVertical: 20 }}>
          Votre espace client reste disponible. L’équipe vous répondra dans vos
          demandes.
        </P>
        <Button
          onPress={() =>
            go("support-native", W.coachApplicationTicket(store)!.id)
          }
        >
          Voir ma candidature
        </Button>
        <TextButton onPress={() => go("account")}>
          Revenir à mon espace
        </TextButton>
      </Section>
    );
  }
  if (
    screen === "become-coach" &&
    W.coachApplicationTicket(store)?.application === "approved"
  ) {
    const application = W.coachApplicationTicket(store)!;
    content = (
      <Section>
        <Eyebrow>CANDIDATURE ACCEPTÉE</Eyebrow>
        <H1>Votre espace coach vous attend.</H1>
        <P muted style={{ marginVertical: 20 }}>
          {application.response}
        </P>
        <Note>
          Vous passez à un compte professionnel, sans bascule vers l’espace
          client. Vos séances passées et vos échanges restent conservés.
          Terminez ou annulez vos séances client à venir avant de continuer.
        </Note>
        <P style={{ marginVertical: 20 }}>
          Vous commencerez par vos documents et qualifications. L’équipe devra
          valider ce dossier avant toute publication.
        </P>
        <Button
          disabled={busy || market.pending > 0}
          onPress={() =>
            run(async () => {
              await market.commitStore((s) =>
                W.activateCoachRole(s, application.id),
              );
              history.current = [];
              setCoachId(store.account!.id);
              setConfig("documents");
              setFocus("documents");
              setScreen("config");
              setModal("");
            })
          }
        >
          Confirmer et préparer mon dossier coach
        </Button>
        <TextButton onPress={() => go("account")}>
          Rester client pour le moment
        </TextButton>
      </Section>
    );
  }
  if (screen === "notifications")
    content = (
      <Section>
        <NotificationsScreen
          limits={notificationLimits}
          onLimit={(key, count) =>
            setNotificationLimits((current) => ({ ...current, [key]: count }))
          }
          actionsOnly={notificationActionsOnly}
          onModeChange={(active, first) => {
            setNotificationActionsOnly(active);
            setNotificationChapter(active ? first : null);
            notificationOffset.current = 0;
            scroll.current?.scrollTo({ y: 0, animated: false });
          }}
          expanded={notificationChapter}
          onExpand={setNotificationChapter}
          key={store.account?.id ?? "guest"}
          store={store}
          busy={busy}
          onOpen={(row) => {
            setStore((s) => ({
              ...s,
              notices: s.notices.map((n) =>
                n.id === row.notice.id && n.recipient === s.account?.id
                  ? { ...n, read: true }
                  : n,
              ),
            }));
            const target = row.target;
            if (target.booking) setSelectedBooking(target.booking);
            if (target.config) setConfig(target.config);
            go(target.screen, target.focus ?? "");
          }}
        />
      </Section>
    );
  if (screen === "messages")
    content = (
      <Section>
        <MessagesScreen
          store={store}
          drafts={messageDrafts.drafts}
          listState={messageList}
          onListChange={(value) => {
            if (value.page !== messageList.page) scroll.current?.scrollTo({ y: 0, animated: false });
            setMessageList(value);
          }}
          onOpen={(c) => {
            const saved = messageDrafts.drafts[c.id]?.booking;
            setSelectedBooking(
              c.bookings.some((b) => b.id === saved) ? saved! : c.booking.id,
            );
            go("chat");
          }}
        />
      </Section>
    );
  if (screen === "chat" && booked && activeConversation)
    content = (
      <Section>
        <ConversationScreen
          key={`${store.account?.id}:${activeConversation.id}`}
          store={store}
          thread={activeConversation}
          entry={booked}
          draft={messageDrafts.drafts[activeConversation.id] ?? { text: "" }}
          ready={messageDrafts.ready}
          storageError={messageDrafts.error}
          onEdit={(text, id) =>
            messageDrafts.edit(activeConversation.id, text, id)
          }
          onSend={(id, retry) =>
            messageDrafts.submit(activeConversation.id, id, retry)
          }
          onRead={market.readConversation}
          onBooking={(id) => {
            setSelectedBooking(id);
            go("bookingDetail");
          }}
          onScrollEnd={() =>
            setTimeout(
              () => scroll.current?.scrollToEnd({ animated: true }),
              80,
            )
          }
        />
      </Section>
    );
  if (screen === "coach") {
    const titles: Record<string, string> = {
      agenda: "Votre prochain mouvement.",
      clients: "Les liens qui comptent.",
      activity: "Votre activité, au clair.",
      settings: "Tout, à votre façon.",
    };
    const captions: Record<string, string> = {
      agenda: dayLabel(day),
      clients: "Un suivi simple, une relation qui dure.",
      activity: "Séances, encaissements et versements.",
      settings: "Votre offre. Vos règles. Votre rythme.",
    };
    const ownBookings = store.bookings.filter((b) => b.coach === activeCoach);
    const coachSelf = coaches.find((c) => c.id === activeCoach);
    const ownOffers = store.offers.filter((o) => o.coach === activeCoach);
    const agendaOffer =
      ownOffers.find((o) => o.id === agendaOfferId && o.active) ??
      ownOffers.find((o) => o.active);
    const todayBookings = ownBookings.filter(
      (b) => b.day === day && b.status === "confirmed",
    );
    content = (
      <>
        <View
          style={[
            styles.top,
            {
              paddingBottom: coachTab === "agenda" ? 26 : 42,
              paddingTop: webWide ? 16 : 20,
            },
          ]}
        >
          <Row between>
            <Wordmark light coach />
            <IconButton
              name="user"
              color="#fff"
              label={live ? "Mon compte professionnel" : "Passer côté client"}
              onPress={() => {
                if (live) {
                  go("account-native");
                  return;
                }
                setRole("client");
                go("account");
              }}
            />
          </Row>
          <Row wrap style={{ marginTop: 20, gap: 10 }}>
            {(
              [
                ["messages", "message", "Messages", unreadMessages],
                ["notifications", "bell", "Notifications", unread],
              ] as const
            ).map(([destination, icon, label, count]) => (
              <Pressable
                key={destination}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={
                  count
                    ? `${count} non lu${count > 1 ? "s" : ""}`
                    : "Tout est à jour"
                }
                onPress={() => go(destination)}
                style={{
                  flex: 1,
                  flexBasis: 142,
                  minWidth: 142,
                  minHeight: 44,
                  borderRadius: 99,
                  borderWidth: 1,
                  borderColor: "#626262",
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}
              >
                <Row style={{ justifyContent: "center", gap: 7 }}>
                  <Icon name={icon} color="#fff" size={17} />
                  <P style={{ color: "#fff", fontSize: 13 }}>{label}</P>
                  {count > 0 && (
                    <View
                      style={{
                        minWidth: 20,
                        height: 20,
                        borderRadius: 99,
                        backgroundColor: "#fff",
                        alignItems: "center",
                        justifyContent: "center",
                        paddingHorizontal: 4,
                      }}
                    >
                      <P style={{ color: t.ink, fontSize: 11, lineHeight: 16 }}>
                        {count > 99 ? "99+" : count}
                      </P>
                    </View>
                  )}
                </Row>
              </Pressable>
            ))}
          </Row>
          {coachTab !== "agenda" && (
            <H1
              style={{
                color: "#fff",
                marginTop: 22,
                marginBottom: 10,
                maxWidth: 340,
              }}
            >
              {titles[coachTab]}
            </H1>
          )}
          {coachTab !== "agenda" && (
            <P style={{ fontSize: 14, color: "#bdbdbd" }}>
              {captions[coachTab]}
            </P>
          )}
        </View>
        <Section style={styles.sheet}>
          {coachTab === "agenda" &&
            notificationRows(store).filter((r) => r.actionable).length > 0 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => go("notifications")}
                style={{ marginBottom: 18 }}
              >
                <Note>
                  <Row between>
                    <P bold style={{ fontSize: 14 }}>
                      {
                        notificationRows(store).filter((r) => r.actionable)
                          .length
                      }{" "}
                      action(s) à traiter
                    </P>
                    <Icon name="chevron" size={17} />
                  </Row>
                </Note>
              </Pressable>
            )}
          {coachTab === "settings" ? (
            <>
              <Setting
                title={publicationStatus(store, activeCoach ?? "0").title}
                description={
                  publicationStatus(store, activeCoach ?? "0").description
                }
                onPress={() => go("checklist-native")}
              />
              {configFor(store, activeCoach ?? "0").published && (
                <TextButton
                  onPress={() =>
                    run(() => setStore(W.publish(store, activeCoach ?? "0")))
                  }
                >
                  Mettre mon profil en pause
                </TextButton>
              )}
              <Setting
                title="Ma checklist de mise en ligne"
                onPress={() => go("checklist-native")}
              />
              {[
                { title: "Mon offre", ids: ["profile", "offers", "places"] },
                {
                  title: "Mon organisation",
                  ids: ["schedule", "rules", "calendars"],
                },
                {
                  title: "Mon compte professionnel",
                  ids: ["documents", "payout", "notifications"],
                },
              ].map((group) => (
                <View key={group.title}>
                  <Eyebrow style={{ marginTop: 28, marginBottom: 8 }}>
                    {group.title.toUpperCase()}
                  </Eyebrow>
                  {reference.coachSections
                    .filter(([id]) => group.ids.includes(id))
                    .map(([id, icon, title, description]) => (
                      <Setting
                        key={id}
                        title={
                          id === "notifications"
                            ? "Préférences de notification"
                            : title
                        }
                        description={description}
                        icon={icon}
                        onPress={() => {
                          if (coachSelf) {
                            setConfigName(coachSelf.name);
                            setConfigBio(coachSelf.bio);
                          }
                          go("config-native", id);
                        }}
                      />
                    ))}
                  {group.title === "Mon organisation" && (
                    <Setting
                      title="Préparer vos clients"
                      description="Matériel, accès et météo"
                      onPress={() => go("config-native", "preparation")}
                    />
                  )}
                </View>
              ))}
              {
                <>
                  {configFor(store, activeCoach ?? "0").suspension?.active && (
                    <Note>
                      Profil suspendu ·{" "}
                      {configFor(store, activeCoach ?? "0").suspension?.reason}.
                      Vos réservations existantes restent accessibles. Contactez
                      l’équipe depuis Aide & mes demandes.
                    </Note>
                  )}
                  <Setting
                    title="Mon compte"
                    onPress={() => go("account-native")}
                  />
                  {store.bookings.some(
                    (b) => b.clientId === store.account?.id,
                  ) && (
                    <Setting
                      title="Mes anciennes séances client"
                      description="Historique et conversations conservés"
                      onPress={() => go("client-history")}
                    />
                  )}
                  <Setting
                    title="Confidentialité"
                    description="Mes données et mes choix"
                    onPress={() => go("privacy-native")}
                  />
                  <Setting
                    title="À propos de la simulation"
                    onPress={() => (live ? setModal("about") : go("tools"))}
                  />
                </>
              }
              <Button
                light
                style={{ marginTop: 24 }}
                onPress={() =>
                  coachSelf
                    ? openProfile(coachSelf)
                    : setNotice("Complétez votre profil coach.")
                }
              >
                Prévisualiser mon profil
              </Button>
              <TextButton
                onPress={() =>
                  run(async () => {
                    await market.signOut();
                    go("welcome");
                  })
                }
              >
                Me déconnecter
              </TextButton>
            </>
          ) : coachTab === "agenda" ? (
            <>
              <Row between style={{ marginBottom: 14 }}>
                <H2>Votre agenda</H2>
              </Row>
              <Row between wrap style={{ marginBottom: 14 }}>
                <TextButton onPress={() => go("external-session-native")}>
                  + Rendez-vous
                </TextButton>
                <TextButton
                  onPress={() => {
                    setConfig("blocks");
                    go("config");
                  }}
                >
                  + Indisponibilité
                </TextButton>
              </Row>

              {coachSelf && !configFor(store, coachSelf.id).published && (
                <Note style={{ marginBottom: 20 }}>
                  <P bold>Préparons votre première réservation.</P>
                  <P>
                    {
                      setupSteps(store, coachSelf.id).filter((s) => s.done)
                        .length
                    }{" "}
                    / 6 étapes terminées
                  </P>
                  <Button
                    light
                    style={{ marginTop: 12 }}
                    onPress={() => go("checklist-native")}
                  >
                    Continuer ma mise en ligne
                  </Button>
                </Note>
              )}
              {dateStrip()}
              <H2 style={{ fontSize: 18, marginTop: 24 }}>Mes rendez-vous</H2>
              {activeCoach && (
                <MobileAgendaAppointments
                  store={store}
                  coach={activeCoach}
                  day={day}
                  onOpen={(item) => {
                    if (item.kind === "booking") {
                      setSelectedBooking(item.id);
                      go("bookingDetail");
                    } else if (item.kind === "group")
                      go("group-manage", item.id);
                    else if (item.kind === "external")
                      go("external-session-native", item.id);
                    else if (item.kind === "block")
                      go("config-native", "blocks");
                    else if (item.kind === "closed") setAgendaToolsOpen(true);
                  }}
                />
              )}
              {coachSelf && (
                <View style={{ marginTop: 24 }}>
                  <Row between>
                    <H2 style={{ fontSize: 18, marginBottom: 8 }}>
                      Mes disponibilités
                    </H2>
                    <TextButton onPress={() => go("config-native", "schedule")}>
                      Configurer
                    </TextButton>
                  </Row>
                  <AvailabilityRangeList
                    store={store}
                    coach={coachSelf.id}
                    day={day}
                    onSelect={setSelectedRange}
                  />
                </View>
              )}
              <Setting
                title="Mes cours en groupe"
                description="Dates, inscriptions et places disponibles"
                icon="all"
                onPress={() => {
                  setConfig("groups");
                  go("config");
                }}
              />
              <Setting
                title="Gérer les départs réservables"
                description={
                  agendaToolsOpen
                    ? "Masquer les horaires détaillés"
                    : "Fermer ou rouvrir un départ"
                }
                onPress={() => setAgendaToolsOpen((v) => !v)}
              />
              {agendaToolsOpen && (
                <>
                  <H2 style={{ fontSize: 18, marginTop: 24, marginBottom: 14 }}>
                    Départs réservables
                  </H2>

                  {agendaOffer && (
                    <Select
                      label="Voir les créneaux de"
                      value={agendaOffer.id}
                      items={ownOffers
                        .filter((o) => o.active)
                        .map((o) => [
                          o.id,
                          `${o.name} · ${o.duration} min · ${euro(o.price)}${o.kind === "Groupe" ? "/pers." : ""}`,
                        ])}
                      onChange={setAgendaOfferId}
                    />
                  )}
                  {coachSelf && agendaOffer ? (
                    <Row wrap>
                      {market.times(coachSelf, day, agendaOffer).map((time) => (
                        <Pressable
                          accessibilityRole="button"
                          key={time}
                          onPress={() =>
                            agendaOffer.kind === "Groupe"
                              ? setNotice(
                                  "Gérez ce cours dans Mes cours en groupe.",
                                )
                              : setStore((s) => ({
                                  ...s,
                                  closed: [
                                    ...s.closed,
                                    `${activeCoach}|${day}|${time}`,
                                  ],
                                }))
                          }
                          style={styles.slot}
                        >
                          <P>{time}</P>
                        </Pressable>
                      ))}
                      {store.closed
                        .filter((k) => k.startsWith(`${activeCoach}|${day}|`))
                        .map((key) => (
                          <Pressable
                            accessibilityRole="button"
                            key={key}
                            onPress={() =>
                              setStore((s) => ({
                                ...s,
                                closed: s.closed.filter((k) => k !== key),
                              }))
                            }
                            style={styles.slot}
                          >
                            <P muted>{key.split("|")[2]} ×</P>
                          </Pressable>
                        ))}
                    </Row>
                  ) : (
                    <Note>
                      Complétez votre profil avant d’ouvrir votre planning.
                    </Note>
                  )}
                  <P small muted style={{ marginTop: 24 }}>
                    Fermer une heure bloque ce départ pour toutes vos offres.
                    Les réservations confirmées sont conservées. Gérez les cours
                    collectifs dans « Mes cours en groupe ».
                  </P>
                  <Note style={{ marginTop: 24 }}>
                    <Row>
                      <Icon name="clock" />
                      <P style={{ fontSize: 14, flex: 1 }}>
                        {agendaOffer
                          ? `${agendaOffer.duration} min · ${euro(agendaOffer.price)}${agendaOffer.kind === "Groupe" ? "/personne" : "/séance"}`
                          : "Créez votre première séance"}{" "}
                        · réservation{" "}
                        {configFor(store, activeCoach ?? "0").notice} h minimum
                        à l’avance.
                      </P>
                    </Row>
                  </Note>
                </>
              )}
            </>
          ) : coachTab === "clients" ? (
            <>
              {Array.from(new Set(ownBookings.map((b) => b.clientId))).map(
                (id) => {
                  const b = ownBookings.find((b) => b.clientId === id)!;
                  return (
                    <Setting
                      key={id}
                      title={b.clientName}
                      description={b.goal || "Son prochain mouvement"}
                      icon="user"
                      onPress={() => {
                        {
                          go("client-native", b.clientId);
                          return;
                        }
                        setSelectedBooking(b.id);
                        go("chat");
                      }}
                    />
                  );
                },
              )}
              {(store.externalSessions ?? [])
                .filter((b) => b.coach === activeCoach && !b.cancelled)
                .map((b) => (
                  <Setting
                    key={b.id}
                    title={b.name}
                    description={`${b.serviceName} · Rendez-vous direct`}
                    onPress={() => go("external-session-native", b.id)}
                  />
                ))}
              {!ownBookings.length && (
                <P muted>Vos nouveaux clients réservés apparaîtront ici.</P>
              )}
            </>
          ) : (
            <>
              {
                <Setting
                  title="Mon compte de versement"
                  description="Coordonnées professionnelles et statut des versements"
                  onPress={() => go("config-native", "payout")}
                />
              }
              <Eyebrow>NET COACH PRÉVISIONNEL</Eyebrow>
              <P bold style={{ fontSize: 42, lineHeight: 50, marginTop: 16 }}>
                {euro(ownBookings.reduce((n, b) => n + W.net(b) * 0.85, 0))}
              </P>
              <P small muted style={{ marginTop: 12 }}>
                Commission de démonstration · 15 %
              </P>
              <Rule />
              <Row between>
                <P>Paiements cumulés</P>
                <P bold>
                  {euro(
                    ownBookings.reduce((n, b) => n + (b.paid ?? b.price), 0),
                  )}
                </P>
              </Row>
              <Row between>
                <P>Remboursements cumulés</P>
                <P bold>
                  {euro(ownBookings.reduce((n, b) => n + (b.refunded ?? 0), 0))}
                </P>
              </Row>
              <Row between>
                <P>Éligible après séance · démo</P>
                <P bold>
                  {euro(
                    ownBookings
                      .filter((b) => b.status !== "confirmed")
                      .reduce((n, b) => n + W.net(b) * 0.85, 0),
                  )}
                </P>
              </Row>
              <Button
                light
                style={{ marginVertical: 20 }}
                onPress={() =>
                  run(() =>
                    exportFile(
                      "partant-activite.csv",
                      "Date;Heure;Client;Paiements;Remboursements;Net coach\n" +
                        ownBookings
                          .map((b) =>
                            [
                              b.day,
                              b.time,
                              '"' + b.clientName.replace(/"/g, '""') + '"',
                              b.paid ?? b.price,
                              b.refunded ?? 0,
                              W.money(W.net(b) * 0.85),
                            ].join(";"),
                          )
                          .join("\n"),
                      "text/csv",
                    ),
                  )
                }
              >
                Télécharger le relevé CSV
              </Button>
              {ownBookings.map((b) => (
                <Setting
                  key={b.id}
                  title={`${b.clientName} · ${dayLabel(b.day, true)}`}
                  description={
                    b.status === "cancelled"
                      ? "Annulée"
                      : "Réservation enregistrée"
                  }
                  onPress={() => {
                    setSelectedBooking(b.id);
                    go("bookingDetail");
                  }}
                  right={<P bold>{euro(b.price)}</P>}
                />
              ))}
              <Note style={{ marginTop: 24 }}>
                Simulation : aucun encaissement, virement ou document fiscal
                réel.
              </Note>
            </>
          )}
        </Section>
      </>
    );
  }
  if (screen === "config")
    content = (
      <Section>
        {config === "profile" ? (
          <>
            <Field
              label="Nom public"
              value={configName}
              onChange={setConfigName}
            />
            <Field
              label="Votre approche"
              value={configBio}
              onChange={setConfigBio}
              multiline
            />
            <Button
              disabled={busy}
              onPress={() =>
                run(async () => {
                  {
                    setStore((s) => ({
                      ...s,
                      coachOverrides: {
                        ...s.coachOverrides,
                        [activeCoach ?? "0"]: {
                          name: configName.trim(),
                          bio: configBio,
                        },
                      },
                    }));
                    setNotice("Profil enregistré.");
                  }
                })
              }
            >
              Enregistrer
            </Button>
          </>
        ) : config === "offers" ? (
          <>
            {store.offers
              .filter((o) => o.coach === activeCoach)
              .map((o) => (
                <Setting
                  key={o.id}
                  title={o.name}
                  description={`${o.kind} · ${o.duration} min · ${euro(o.price)}`}
                  onPress={() =>
                    run(async () => {
                      setStore((s) => ({
                        ...s,
                        offers: s.offers.map((x) =>
                          x.id === o.id ? { ...x, active: !x.active } : x,
                        ),
                      }));
                    })
                  }
                  right={<P small>{o.active ? "Active" : "En pause"}</P>}
                />
              ))}
            <H2 style={{ marginTop: 24, marginBottom: 14 }}>
              Créer une séance
            </H2>
            <Field
              label="Nom de la séance"
              value={offerName}
              onChange={setOfferName}
            />
            <Select
              label="Format"
              value={offerKind}
              items={["Individuel", "Duo", "Groupe"]}
              onChange={setOfferKind}
            />
            <Field
              label="Durée (minutes)"
              value={offerDuration}
              onChange={setOfferDuration}
              numeric
            />
            <Field
              label={
                offerKind === "Groupe"
                  ? "Prix par personne (€)"
                  : "Prix de la séance (€)"
              }
              value={offerPrice}
              onChange={setOfferPrice}
              numeric
            />
            {offerKind === "Groupe" && (
              <Field
                label="Nombre maximum de participants"
                value={offerCapacity}
                onChange={setOfferCapacity}
                numeric
              />
            )}
            <Button
              disabled={busy}
              onPress={() =>
                run(async () => {
                  const price = Number(offerPrice.replace(",", ".")),
                    duration = Number(offerDuration),
                    capacity =
                      offerKind === "Duo"
                        ? 2
                        : offerKind === "Groupe"
                          ? Number(offerCapacity)
                          : 1;
                  if (
                    !offerName.trim() ||
                    !Number.isFinite(price) ||
                    price < 0 ||
                    !Number.isInteger(duration) ||
                    duration < 15 ||
                    duration > 240 ||
                    !Number.isInteger(capacity) ||
                    capacity < 1 ||
                    capacity > 20 ||
                    (offerKind === "Groupe" && capacity < 2)
                  )
                    throw Error(
                      "Vérifiez le nom, le prix, la durée et le nombre de participants.",
                    );
                  setStore((s) => ({
                    ...s,
                    offers: [
                      ...s.offers,
                      {
                        id: Crypto.randomUUID(),
                        coach: activeCoach ?? "0",
                        name: offerName,
                        kind: offerKind,
                        duration,
                        price,
                        active: true,
                        capacity,
                      },
                    ],
                  }));
                  setOfferName("");
                  setNotice("Offre enregistrée. Ouvrez ensuite ses créneaux.");
                })
              }
            >
              Enregistrer l’offre
            </Button>
          </>
        ) : config === "groups" ? (
          <>
            <H1>Un coach.{"\n"}Une énergie collective.</H1>
            <P muted style={{ marginTop: 12, marginBottom: 24 }}>
              Ouvrez des cours datés. Leur durée bloque votre agenda, même avant
              la première inscription.
            </P>
            <Button
              onPress={() => {
                setGroupOffer(
                  store.offers.find(
                    (o) =>
                      o.coach === activeCoach &&
                      o.kind === "Groupe" &&
                      o.active,
                  )?.id ?? "",
                );
                const groupO = store.offers.find(
                  (o) =>
                    o.coach === activeCoach && o.kind === "Groupe" && o.active,
                );
                const coachSelf = coaches.find((c) => c.id === activeCoach);
                if (coachSelf && groupO) {
                  const f = offerFormats(coachSelf, groupO)[0] ?? "";
                  setGroupFormat(f);
                  setGroupAddress(offerAddress(store, coachSelf, f));
                }
                setGroupTime("");
                setModal("open-group");
              }}
            >
              Planifier un cours
            </Button>
            {(store.groups ?? [])
              .filter((g) => g.offer.coach === activeCoach)
              .map((g) => (
                <Setting
                  key={g.id}
                  title={`${dayLabel(g.day, true)} · ${g.time}`}
                  description={`${g.offer.name} · ${g.offer.capacity} places maximum · ${g.address}`}
                  onPress={() => {
                    {
                      go("group-manage", g.id);
                      return;
                    }
                    setDay(g.day);
                    setCoachTab("agenda");
                    go("coach");
                  }}
                />
              ))}
            <TextButton onPress={() => go("config-native", "offers")}>
              Gérer mes offres
            </TextButton>
          </>
        ) : config === "schedule" ? (
          <>
            <H1>Votre semaine,{"\n"}à votre rythme.</H1>
            <P muted style={{ marginTop: 12, marginBottom: 24 }}>
              Retrouvez les plages proposées dans votre agenda.
            </P>
            {dateStrip()}
            <Note style={{ marginTop: 24 }}>
              La configuration du planning est disponible dans la simulation
              React Native. Sa persistance serveur sera raccordée au moteur
              partagé.
            </Note>
            <Button
              light
              style={{ marginTop: 24 }}
              onPress={() => {
                setCoachTab("agenda");
                go("coach");
              }}
            >
              Revenir à mon agenda
            </Button>
          </>
        ) : config === "calendars" ? (
          <>
            <H1>Un planning.{"\n"}Tous vos agendas.</H1>
            <P muted style={{ marginTop: 12, marginBottom: 24 }}>
              Évitez les doubles réservations en connectant votre agenda.
            </P>
            {["Google Calendar", "Apple Calendar", "Outlook"].map(
              (provider) => (
                <Setting
                  key={provider}
                  title={provider}
                  description="Non connecté"
                  icon="calendar"
                  onPress={() =>
                    setNotice(
                      "Configuration développeur nécessaire. Aucune connexion externe n’est encore active.",
                    )
                  }
                />
              ),
            )}
            <Note style={{ marginTop: 24 }}>
              Les disponibilités externes ne sont pas synchronisées pour le
              moment. Tenez votre planning Partant à jour.
            </Note>
          </>
        ) : config === "payout" ? (
          <>
            <H1>Votre activité,{"\n"}vos revenus.</H1>
            <Note style={{ marginTop: 24 }}>
              Le paiement et les versements restent reportés à l’étape 4. Aucun
              compte bancaire n’est demandé dans cette version.
            </Note>
          </>
        ) : (
          <>
            <H2>{reference.coachSections.find((x) => x[0] === config)?.[2]}</H2>
            <P muted style={{ marginTop: 12 }}>
              Cette configuration est disponible dans la simulation React
              Native. Son branchement serveur reste à réaliser.
            </P>
            <Button
              light
              style={{ marginTop: 24 }}
              onPress={() =>
                Linking.openURL(
                  "http://127.0.0.1:8766/partant.html?version=a1-a9",
                )
              }
            >
              Consulter le prototype de référence
            </Button>
          </>
        )}
      </Section>
    );
  const modalTitles: Record<string, string> = {
    "open-group": "Ouvrir un cours en groupe",
    location: "Votre secteur en Île-de-France",
    filters: "Affinez votre recherche",
    date: "Votre prochain moment",
    "booking-date": "Choisir un créneau",
    sort: "Trier les coachs",
    sports: "Toutes les pratiques",
    compare: "Votre choix, en un regard",
    reviews: "Les avis de ses clients",
    cancel: "Annuler votre séance",
    "change-booking": "Modifier votre séance",
    address: "Votre lieu de rendez-vous",
    "booking-info": "Votre séance",
    "account-settings": "Mon compte & mes rappels",
    trust: "Confiance & sécurité",
    help: "Aide & annulations",
    about: "À propos de ce prototype",
    checklist: "Votre activité prend forme",
  };
  let modalBody: React.ReactNode = null;
  if (modal === "leave-registration")
    modalBody = (
      <>
        <H2>Continuer sans terminer l’inscription ?</H2>
        <P muted style={{ marginVertical: 16 }}>
          Votre espace n’est pas encore créé. Vous pourrez vous reconnecter plus
          tard pour le compléter.
        </P>
        <Button onPress={() => setModal("")}>Terminer mon inscription</Button>
        <TextButton
          onPress={() =>
            run(async () => {
              try {
                await market.signOut();
              } catch (error) {
                setModal("");
                throw error;
              }
              pendingJourney.current = null;
              newRegistration.current = false;
              setPendingCheckout(false);
              go("explore");
            })
          }
        >
          Quitter et explorer
        </TextButton>
      </>
    );
  if (modal === "open-group")
    modalBody = (
      <>
        <Select
          label="Votre cours"
          value={groupOffer}
          items={store.offers
            .filter(
              (o) => o.coach === activeCoach && o.active && o.kind === "Groupe",
            )
            .map((o) => [
              o.id,
              `${o.name} · ${euro(o.price)}/pers. · ${o.capacity} places`,
            ])}
          onChange={(id) => {
            setGroupOffer(id);
            const o = store.offers.find((o) => o.id === id),
              c = coaches.find((c) => c.id === activeCoach);
            if (c) {
              const f = offerFormats(c, o)[0] ?? "";
              setGroupFormat(f);
              setGroupAddress(offerAddress(store, c, f));
            }
          }}
        />
        {!groupOffer && (
          <Note>Créez d’abord une offre Groupe dans Séances & tarifs.</Note>
        )}
        <Select
          label="Date"
          value={groupDay}
          items={Array.from({ length: 28 }, (_, i) => {
            const d = addDays(today(), i + 1);
            return [d, dayLabel(d)];
          })}
          onChange={setGroupDay}
        />
        <Field
          label="Horaire (HH:MM)"
          value={groupTime}
          onChange={setGroupTime}
        />
        {
          <Select
            label="Format du lieu"
            value={groupFormat}
            items={offerFormats(
              coaches.find((c) => c.id === activeCoach)!,
              store.offers.find((o) => o.id === groupOffer),
            ).map((id) => [
              id,
              locationLabel(
                store,
                coaches.find((c) => c.id === activeCoach)!,
                id,
              ),
            ])}
            onChange={(f) => {
              setGroupFormat(f);
              setGroupAddress(
                offerAddress(
                  store,
                  coaches.find((c) => c.id === activeCoach)!,
                  f,
                ),
              );
            }}
          />
        }
        <Field
          label="Lieu du cours"
          value={groupAddress}
          onChange={setGroupAddress}
        />
        <Note>
          La durée, le lieu, le tarif et le nombre de places de cette offre sont
          conservés pour ce cours.
        </Note>
        <Button
          disabled={!groupOffer || busy}
          style={{ marginTop: 20 }}
          onPress={() =>
            run(async () => {
              const o = store.offers.find((o) => o.id === groupOffer);
              if (!o) throw Error("Choisissez une offre.");
              setStore(
                openGroup(store, {
                  id: Crypto.randomUUID(),
                  offer: o,
                  day: groupDay,
                  time: groupTime,
                  address: groupAddress,
                  format: groupFormat,
                }),
              );
              setModal("");
              setNotice("Votre cours est ouvert aux réservations.");
            })
          }
        >
          Ouvrir ce cours
        </Button>
      </>
    );
  if (modal === "location")
    modalBody = (
      <SectorSearch
        value={pref.city}
        onChange={(city) => {
          preference({ city });
          setModal("");
        }}
      />
    );
  if (modal === "filters")
    modalBody = (
      <>
        <Select label="Type de séance" value={sessionKind} items={["Tous", "Individuel", "Duo", "Groupe"]} onChange={setSessionKind} />
        <View style={{ marginBottom: 18 }}>
          <P bold>Prix maximum par séance · {budget} €</P>
          <BudgetSlider value={budget} onChange={setBudget} />
        </View>
        <Select
          label="Distance maximale"
          value={String(distance)}
          items={[1, 2, 5, 10].map((v) => [String(v), `${v} km`])}
          onChange={(v) => setDistance(Number(v))}
        />
        <Select
          label="Lieu de la séance"
          value={format}
          items={["Tous", ...placeTypes]}
          onChange={setFormat}
        />
        <Button onPress={() => setModal("")}>Voir les coachs</Button>
        <TextButton
          onPress={() => {
            resetFilters();
            setModal("");
          }}
        >
          Réinitialiser les filtres
        </TextButton>
      </>
    );
  if (
    modal === "date" ||
    modal === "booking-date" ||
    modal === "change-booking"
  )
    modalBody = (
      <>
        {dateStrip()}
        <P small muted style={{ marginTop: 16, marginBottom: 14 }}>
          Heure de Paris
        </P>
        {modal === "date" ? (
          <>
            <Select
              label="À quelle heure ?"
              value={hour}
              items={[
                ["", "Toutes les heures"],
                ...[
                  ...new Set([
                    ...Array.from({ length: 48 }, (_, i) =>
                      endTime("00:00", i * 30),
                    ),
                    ...coaches.flatMap((c) => market.times(c, day)),
                  ]),
                ]
                  .sort()
                  .map((v) => [v, v] as [string, string]),
              ]}
              onChange={setHour}
            />
            <Button
              onPress={() => {
                setPeriod("all");
                setDateExplicit(true);
                setModal("");
              }}
            >
              Voir les disponibilités
            </Button>
          </>
        ) : (
          <>
            {(modal === "change-booking" && booked
              ? coaches.find((c) => c.id === booked.coach)
              : coach) && (
              <Row wrap>
                {market
                  .times(
                    (modal === "change-booking" && booked
                      ? coaches.find((c) => c.id === booked.coach)
                      : coach)!,
                    day,
                    modal === "change-booking"
                      ? store.offers.find((o) => o.id === booked?.offerId)
                      : offer,
                  )
                  .filter(
                    (time) =>
                      modal !== "change-booking" ||
                      !booked ||
                      formatsAt(
                        store,
                        coaches.find((c) => c.id === booked.coach)!,
                        store.offers.find((o) => o.id === booked.offerId),
                        day,
                        time,
                      ).includes(booked.format),
                  )
                  .map((time) => (
                    <Pressable
                      accessibilityRole="button"
                      key={time}
                      style={styles.slot}
                      onPress={() =>
                        run(async () => {
                          if (modal === "booking-date" && draft && coach) {
                            const allowed = formatsAt(
                              store,
                              coach,
                              offer,
                              day,
                              time,
                            );
                            const f = allowed.includes(draft.format)
                              ? draft.format
                              : allowed[0];
                            if (!f)
                              throw Error(
                                "Aucun lieu compatible avec cet horaire.",
                              );
                            const next = {
                              ...draft,
                              day,
                              time,
                              format: f,
                              address:
                                f === draft.format
                                  ? draft.address
                                  : offerAddress(store, coach, f),
                              locationName: locationLabel(store, coach, f),
                              locationInstructions:
                                coachLocations(store, coach)[f]?.instructions ??
                                "",
                            };
                            setDraft({
                              ...next,
                              price: offer
                                ? quotePrice(store, next, offer)
                                : next.price,
                            });
                            setModal("");
                            return;
                          }
                          if (!booked) return;
                          setChangeTarget({ day, time });
                          setModal("confirm-change");
                        })
                      }
                    >
                      <P style={{ fontFamily: t.medium }}>{time}</P>
                    </Pressable>
                  ))}
              </Row>
            )}
            <P small muted style={{ marginTop: 16 }}>
              Choisissez une heure disponible. Si aucun horaire n’apparaît,
              essayez une autre date.
            </P>
          </>
        )}
      </>
    );
  if (modal === "confirm-change" && booked && changeTarget)
    modalBody = (
      <>
        <H2>Votre nouvelle séance</H2>
        <P muted style={{ marginTop: 16 }}>
          Actuellement : {dayLabel(booked.day)} à {booked.time}
        </P>
        <P bold style={{ marginTop: 12 }}>
          Nouveau : {dayLabel(changeTarget.day)} à {changeTarget.time}
        </P>
        <P style={{ marginTop: 12 }}>
          {booked.serviceName} · {booked.duration} min · {booked.address}
        </P>
        <Note style={{ marginVertical: 20 }}>
          Prix conservé : {euro(booked.price)}. Aucun supplément. Le coach
          recevra une notification et l’ancien créneau sera libéré.
        </Note>
        <Button
          disabled={busy}
          onPress={() =>
            run(async () => {
              const { day, time } = changeTarget;
              if (!booked) return;
              {
                setStore(W.reschedule(store, booked.id, day, time));
              }
              setModal("");
              setNotice("Séance modifiée. Le coach a reçu une notification.");
            })
          }
        >
          Confirmer la modification
        </Button>
        <TextButton onPress={() => setModal("change-booking")}>
          Choisir une autre heure
        </TextButton>
      </>
    );
  if (modal === "sort")
    modalBody = (
      <>
        {[
          ["recommended", "Pour vous"],
          ["distance", "Les plus proches"],
          ["price", "Prix croissant"],
          ["rating", "Les mieux notés"],
        ].map(([id, title]) => (
          <Choice
            key={id}
            title={title}
            active={sort === id}
            onPress={() => {
              setSort(id);
              setModal("");
            }}
          />
        ))}
      </>
    );
  if (modal === "sports")
    modalBody = (
      <>
        {Object.keys(reference.sportGoals).map((sportName) => (
          <Choice
            key={sportName}
            title={sportName}
            active={sport === sportName}
            onPress={() => {
              setSport(sportName);
              setModal("");
            }}
          />
        ))}
      </>
    );
  if (modal === "compare")
    modalBody = (
      <Row style={{ alignItems: "flex-start", gap: 12 }}>
        {comparison.map((id) => {
          const c = coaches.find((c) => c.id === id);
          if (!c) return null;
          const next = discoveries.get(c.id) ?? unrestrictedMatch(c);
          return (
            <View key={id} style={{ flex: 1 }}>
              <Photo
                uri={c.photoUri}
                index={c.photo}
                height={106}
                style={{ borderRadius: 8 }}
              />
              <H2 style={{ fontSize: 18, marginVertical: 12 }}>{c.name}</H2>
              <P small>{next?.offer.name ?? c.sport}</P>
              <Rule />
              <P bold>
                {next
                  ? `${next.variablePrice ? "Dès " : ""}${euro(next.price)}${next.offer.kind === "Groupe" ? " / personne" : next.offer.kind === "Duo" ? " pour 2" : ""}`
                  : "Voir les offres"}
              </P>
              <P small muted>
                {c.dist !== null ? `${c.dist} km` : c.area}
              </P>
              {c.rating && (
                <P small>
                  ★ {c.rating} · {c.reviews} avis
                </P>
              )}
              <Rule />
              <P small>
                {c.formats.map((f) => locationLabel(store, c, f)).join(" · ")}
              </P>
              <View style={{ marginTop: 16 }}>
                <Button onPress={() => openProfile(c)}>Voir le profil</Button>
              </View>
            </View>
          );
        })}
      </Row>
    );
  if (modal === "reviews")
    modalBody = (
      <>
        <H2>
          ★ {coach?.rating} · {coach?.reviews} avis
        </H2>
        <P small muted style={{ marginTop: 14 }}>
          Les avis de démonstration sont disponibles dans le mode local. Le
          détail connecté nécessite le parcours après-séance.
        </P>
      </>
    );
  if (modal === "cancel")
    modalBody = (
      <>
        <P>Votre séance sera annulée et les places seront libérées.</P>
        {booked && (
          <Note style={{ marginTop: 16 }}>
            <P>
              {booked.serviceName} · {dayLabel(booked.day)} à {booked.time}
            </P>
            <P bold style={{ marginTop: 12 }}>
              Remboursement :{" "}
              {euro(
                store.account?.role === "coach" ||
                  instant(booked.day, booked.time) - now() >=
                    (booked.cancelHours ?? 24) * 3600000
                  ? W.net(booked)
                  : 0,
              )}
            </P>
            <P small>
              Annulation gratuite jusqu’à {booked.cancelHours ?? 24} h avant.{" "}
              {store.account?.role !== "coach" &&
              instant(booked.day, booked.time) - now() <
                (booked.cancelHours ?? 24) * 3600000
                ? "Ce délai est dépassé : le montant déjà payé reste dû."
                : "Aucun montant supplémentaire à régler."}
            </P>
          </Note>
        )}
        <Note style={{ marginVertical: 20 }}>
          {"Le remboursement est simulé. Aucun mouvement bancaire réel."}
        </Note>
        <Button
          disabled={busy}
          onPress={() =>
            run(async () => {
              if (!booked) return;
              setStore(
                W.cancelSession(store, booked.id, "Annulation par le client"),
              );
              setModal("");
              setNotice("Votre séance a été annulée. Le coach est prévenu.");
            })
          }
        >
          Confirmer l’annulation
        </Button>
        <TextButton onPress={() => setModal("")}>Garder ma séance</TextButton>
      </>
    );
  if (modal === "address")
    modalBody = (
      <>
        <H2>{booked?.address}</H2>
        <Button
          light
          style={{ marginTop: 24 }}
          onPress={() =>
            Linking.openURL(
              `https://www.openstreetmap.org/search?query=${encodeURIComponent(booked?.address ?? "")}`,
            )
          }
        >
          Ouvrir la carte
        </Button>
      </>
    );
  if (modal === "booking-info")
    modalBody = (
      <>
        <P>{booked?.serviceName}</P>
        <P muted>
          {booked?.duration} min · {booked?.seats} participant(s)
        </P>
        <P style={{ marginTop: 16 }}>Total : {euro(booked?.price ?? 0)}</P>
      </>
    );
  if (modal === "account-settings")
    modalBody = (
      <>
        <Field label="Votre prénom et nom" value={name} onChange={setName} />
        <P muted style={{ marginBottom: 18 }}>
          {store.account?.email ?? "Mode invité"}
        </P>
        <Button
          onPress={() =>
            run(async () => {
              if (!store.account) {
                setModal("");
                go("login");
                return;
              }
              if (!name.trim()) throw Error("Indiquez votre nom.");
              setStore((s) => ({
                ...s,
                account: s.account ? { ...s.account, name: name.trim() } : null,
              }));
              setModal("");
              setNotice("Votre compte a été mis à jour.");
            })
          }
        >
          Enregistrer
        </Button>
      </>
    );
  if (modal === "trust")
    modalBody = (
      <>
        <H2>Rencontrer un coach en confiance.</H2>
        <P style={{ marginTop: 16 }}>
          Identité, qualifications et avis accompagnent votre choix.
        </P>
        <Note style={{ marginTop: 20 }}>
          {live
            ? "Le badge de vérification est attribué après validation du dossier par l’équipe Partant. Les avis sont liés à des séances réalisées."
            : "Dans la démonstration, les profils, vérifications et avis sont fictifs."}
        </Note>
      </>
    );
  if (modal === "help")
    modalBody = (
      <>
        <H2>Un imprévu ?</H2>
        <P style={{ marginTop: 16 }}>
          Retrouvez votre réservation dans « Séances » pour contacter le coach,
          modifier votre créneau ou consulter les conditions d’annulation.
        </P>
        <Button style={{ marginTop: 24 }} onPress={() => go("bookings")}>
          Mes séances
        </Button>
      </>
    );
  if (modal === "about")
    modalBody = (
      <>
        <P>
          Partant vous aide à trouver un coach disponible et à organiser vos
          séances près de chez vous.
        </P>
        <P muted style={{ marginTop: 16 }}>
          {live
            ? "Comptes et données partagés sur le serveur de développement. Réservations sans encaissement ; les paiements et intégrations externes restent à activer."
            : "Comptes, paiements, avis et vérifications fictifs. Données conservées sur cet appareil uniquement."}
        </P>
        {!live && (
          <Button
            light
            style={{ marginTop: 24 }}
            onPress={() =>
              Linking.openURL(
                "http://127.0.0.1:8766/partant.html?version=a1-a9",
              )
            }
          >
            Voir la référence validée
          </Button>
        )}
        {!live && (
          <TextButton
            onPress={() => {
              setStore(initialStore);
              go("welcome");
              setModal("");
            }}
          >
            Réinitialiser la démo
          </TextButton>
        )}
      </>
    );
  if (modal === "checklist")
    modalBody = (
      <>
        <H1>Faisons place{"\n"}à vos prochains clients.</H1>
        <P muted style={{ marginTop: 16 }}>
          Avancez à votre rythme et enregistrez chaque étape.
        </P>
        {[
          ["profile", "Présentez-vous"],
          ["offers", "Créez votre offre"],
          ["places", "Choisissez vos lieux"],
          ["schedule", "Ouvrez votre planning"],
          ["documents", "Vérifiez votre profil"],
          ["payout", "Activez vos versements"],
        ].map(([id, title], i) => (
          <Setting
            key={id}
            title={`${i + 1} · ${title}`}
            onPress={() => {
              setConfig(id);
              go("config");
            }}
          />
        ))}
      </>
    );
  const flowProps = {
    store,
    setStore,
    commitStore: market.commitStore,
    coachId,
    bookingId: selectedBooking,
    focus,
    go,
    message: setNotice,
    refresh: market.refresh,
    selectBooking: setSelectedBooking,
    openCoach: (id: string) => {
      const c = coaches.find((c) => c.id === id);
      if (c) openProfile(c);
    },
    choose: (
      c: Coach,
      d: string,
      time: string,
      o: Offer,
      f?: string,
      seats?: number,
    ) => {
      setDay(d);
      chooseTime(c, time, o, d, f, seats);
    },
  };
  const nativeScreens = [
    "client-history",
    "tools",
    "accounts",
    "account-native",
    "client-native",
    "repeat-native",
    "review-native",
    "reviews-native",
    "new-alert",
    "alerts-native",
    "support-native",
    "report-native",
    "team",
    "group-manage",
    "group-details-native",
    "partial-native",
    "transfer-native",
    "proposal-create",
    "proposal-native",
    "checklist-native",
  ];
  if (
    nativeScreens.includes(screen) &&
    (!live || !["tools", "accounts"].includes(screen))
  ) {
    content = (
      <Section>
        <CompleteFlows {...flowProps} screen={screen} />
      </Section>
    );
    barTitle[screen] = (
      {
        tools: "Simulation Partant",
        accounts: "Comptes de démonstration",
        "account-native": "Mon compte",
        "client-history": "Mes anciennes séances client",
        "client-native": "Fiche client",
        "repeat-native": "Garder le rythme",
        "review-native": "Votre avis",
        "reviews-native": "Avis clients",
        "new-alert": "Créer une alerte",
        "alerts-native": "Mes alertes",
        "support-native": "Mes demandes",
        "report-native": "Assistance",
        team: "Équipe Partant",
        "group-manage": "Gérer mon cours",
        "group-details-native": "Un moment à plusieurs",
        "partial-native": "Annuler certaines places",
        "transfer-native": "Changer de cours",
        "proposal-create": "Proposer un changement",
        "proposal-native": "Changement proposé",
        "checklist-native": "Mise en ligne",
      } as Record<string, string>
    )[screen];
  }
  if (
    [
      "external-session-native",
      "availability-help-native",
      "repeat-group-native",
    ].includes(screen)
  ) {
    content = (
      <Section>
        <AgendaTools
          key={`${screen}:${focus}`}
          {...flowProps}
          screen={screen}
        />
      </Section>
    );
    barTitle[screen] =
      screen === "external-session-native"
        ? "Rendez-vous direct"
        : screen === "repeat-group-native"
          ? "Dupliquer un cours"
          : "Mon planning";
  }
  if (
    [
      "privacy-native",
      "privacy-policy",
      "terms-native",
      "privacy-request",
      "delete-account-native",
    ].includes(screen)
  ) {
    content = (
      <Section>
        <PrivacyScreen
          key={`${screen}:${focus}:${store.account?.id ?? "guest"}`}
          {...flowProps}
          screen={screen}
          submitRequest={market.submitPrivacyRequest}
          deleteAccount={market.deleteOwnAccount}
        />
      </Section>
    );
    barTitle[screen] =
      screen === "terms-native"
        ? "Conditions d’utilisation"
        : "Confidentialité";
  }
  if (screen === "config" && config !== "groups")
    content = (
      <Section>
        <CoachConfiguration
          {...flowProps}
          section={config}
          initialDate={
            config === "dates" && /^\d{4}-\d{2}-\d{2}$/.test(focus)
              ? focus
              : undefined
          }
          saveAction={configSave}
          onDirtyChange={setConfigDirty}
        />
      </Section>
    );
  if (screen === "setup" && draft?.kind === "Groupe" && offer) {
    const g = store.groups?.find(
        (g) =>
          g.offer.id === draft.offerId &&
          g.day === draft.day &&
          g.time === draft.time,
      ),
      left = remaining(g?.offer ?? offer, draft.day, draft.time, store);
    barTitle.setup = "Vos places";
    content = (
      <Section>
        <H1>À plusieurs,{"\n"}à votre rythme.</H1>
        <Note style={{ marginVertical: 24 }}>
          <H2>{draft.serviceName}</H2>
          <P>
            {dayLabel(draft.day)} · {draft.time} · {draft.duration} min{"\n"}
            {draft.locationName ? draft.locationName + " · " : ""}
            {draft.address}
            {draft.locationInstructions
              ? "\n" + draft.locationInstructions
              : ""}
          </P>
        </Note>
        <Select
          label="Combien de participants ?"
          value={String(draft.seats)}
          items={Array.from({ length: left }, (_, i) => [
            String(i + 1),
            `${i + 1} personne${i ? "s" : ""}`,
          ])}
          onChange={(v) =>
            setDraft({
              ...draft,
              seats: Number(v),
              participantNames: Array.from(
                { length: Number(v) },
                (_, i) =>
                  draft.participantNames?.[i] ??
                  (i === 0 ? (store.account?.name ?? "") : ""),
              ),
              price: (g?.offer.price ?? offer.price) * Number(v),
            })
          }
        />
        <P small muted>
          Vous réservez pour vous et vos accompagnants. Vous êtes le contact de
          cette réservation.
        </P>
        {Array.from({ length: draft.seats }, (_, i) => (
          <Field
            key={i}
            label={`Prénom du participant ${i + 1} (facultatif)`}
            value={
              draft.participantNames?.[i] ??
              (i === 0 ? (store.account?.name ?? "") : "")
            }
            onChange={(v) => {
              const names = Array.from(
                { length: draft.seats },
                (_, j) =>
                  draft.participantNames?.[j] ??
                  (j === 0 ? (store.account?.name ?? "") : ""),
              );
              names[i] = v;
              setDraft({ ...draft, participantNames: names });
            }}
          />
        ))}
        <TextButton
          onPress={() => {
            setDay(draft.day);
            go("profile");
          }}
        >
          Choisir un autre cours
        </TextButton>
        <View style={{ marginVertical: 20 }}>
          <Field
            label="Un objectif ou une précision facultative"
            value={draft.goal}
            onChange={(goal) => setDraft({ ...draft, goal })}
            multiline
          />
        </View>
        <Row between>
          <P>Prix par personne</P>
          <P bold>{euro(g?.offer.price ?? offer.price)}</P>
        </Row>
        <Row between>
          <H2>Total</H2>
          <H2>{euro(draft.price)}</H2>
        </Row>
        <Note style={{ marginTop: 20 }}>
          {left} places encore disponibles. Les places sont attribuées à la
          confirmation du paiement simulé.
        </Note>
      </Section>
    );
  }
  if (screen === "bookingDetail" && booked)
    content = (
      <>
        {content}
        <Section>
          <BookingExtras {...flowProps} />
        </Section>
      </>
    );
  if (screen === "profile" && coach)
    content = (
      <>
        {content}
        <Section>
          <Button light onPress={() => go("new-alert", coach.id)}>
            Suivre ses disponibilités
          </Button>
          <TextButton onPress={() => go("reviews-native", coach.id)}>
            Voir les avis et réponses
          </TextButton>
          <TextButton onPress={() => go("report-native", "coach:" + coach.id)}>
            Signaler ce profil
          </TextButton>
        </Section>
      </>
    );
  if (["account", "bookings"].includes(screen)) {
    const attempts =
      store.attempts?.filter(
        (p) => p.owner === store.account?.id && p.status !== "success",
      ) ?? [];
    if (attempts.length)
      content = (
        <>
          {content}
          <Section>
            <H2>Séances à confirmer</H2>
            {attempts
              .slice(-3)
              .reverse()
              .map((p) => (
                <Setting
                  key={p.id}
                  title={`${dayLabel(p.draft.day, true)} · ${p.draft.time}`}
                  description={`${euro(p.draft.price)} · aucun débit`}
                  onPress={() => {
                    setDraft(p.draft);
                    setAttemptId(p.id);
                    setPaymentMethod(p.method);
                    go("payment");
                  }}
                />
              ))}
          </Section>
        </>
      );
  }
  if (!live && screen === "welcome")
    content = (
      <>
        {content}
        <Section>
          <TextButton onPress={() => go("tools")}>
            À propos de la simulation
          </TextButton>
        </Section>
      </>
    );
  if (screen === "explore" && results.length > 0)
    content = (
      <>
        {content}
        <Section>
          <TextButton onPress={() => go("new-alert")}>
            M’alerter de nouvelles disponibilités
          </TextButton>
        </Section>
      </>
    );
  if (
    screen === "config" &&
    ["schedule", "rules", "preparation"].includes(config)
  )
    sticky = (
      <View style={styles.sticky}>
        <Button disabled={!configDirty} onPress={() => configSave.current?.()}>
          {config === "schedule"
            ? "Enregistrer les modifications"
            : "Enregistrer les réglages"}
        </Button>
      </View>
    );
  if (webWide && screen === "coach" && activeCoach) {
    if (coachTab === "agenda")
      content = (
        <DesktopAgenda
          store={store}
          coachId={activeCoach}
          initialDate={day}
          onSelectedDate={setDay}
          onRange={setSelectedRange}
          onReopen={(key) => {
            if (!busy && (!live || !market.pending))
              setStore((s) => ({
                ...s,
                closed: s.closed.filter((k) => k !== key),
              }));
          }}
          renderDay={(selectedDay) => {
            const own = coaches.find((c) => c.id === activeCoach);
            const offers = store.offers.filter(
              (o) => o.coach === activeCoach && o.active,
            );
            const selected =
              offers.find((o) => o.id === agendaOfferId) ?? offers[0];
            const times =
              own && selected ? market.times(own, selectedDay, selected) : [];
            const closed = store.closed.filter((k) =>
              k.startsWith(`${activeCoach}|${selectedDay}|`),
            );
            const pending = busy || (live && market.pending > 0);
            return (
              <View testID="desktop-day-slots" style={{ paddingVertical: 16 }}>
                <H2 style={{ marginBottom: 16 }}>Départs réservables</H2>
                {selected ? (
                  <Select
                    label="Voir les créneaux de"
                    value={selected.id}
                    items={offers.map((o) => [
                      o.id,
                      `${o.name} · ${o.duration} min · ${euro(o.price)}${o.kind === "Groupe" ? "/pers." : ""}`,
                    ])}
                    onChange={setAgendaOfferId}
                  />
                ) : (
                  <TextButton onPress={() => go("config-native", "offers")}>
                    Créer ma première offre
                  </TextButton>
                )}
                <Row wrap>
                  {times.map((time) => (
                    <Pressable
                      key={time}
                      accessibilityRole="button"
                      accessibilityLabel={
                        selected?.kind === "Groupe"
                          ? `Gérer le cours de ${time}`
                          : `Fermer le départ de ${time}`
                      }
                      disabled={pending}
                      onPress={() => {
                        if (selected?.kind === "Groupe") {
                          const group = store.groups?.find(
                            (g) =>
                              g.offer.id === selected.id &&
                              g.day === selectedDay &&
                              g.time === time &&
                              !g.cancelled,
                          );
                          if (group) go("group-manage", group.id);
                          else go("config-native", "groups");
                        } else
                          setStore((s) => ({
                            ...s,
                            closed: [
                              ...new Set([
                                ...s.closed,
                                `${activeCoach}|${selectedDay}|${time}`,
                              ]),
                            ],
                          }));
                      }}
                      style={styles.slot}
                    >
                      <P>{time}</P>
                    </Pressable>
                  ))}
                  {closed.map((key) => (
                    <Pressable
                      key={key}
                      accessibilityRole="button"
                      accessibilityLabel={`Rouvrir le départ de ${key.split("|")[2]}`}
                      disabled={pending}
                      onPress={() =>
                        setStore((s) => ({
                          ...s,
                          closed: s.closed.filter((k) => k !== key),
                        }))
                      }
                      style={styles.slot}
                    >
                      <P muted>{key.split("|")[2]} · fermé</P>
                    </Pressable>
                  ))}
                </Row>
                {!!selected && !times.length && !closed.length && (
                  <P muted>
                    Aucun départ proposé pour cette offre à cette date.
                  </P>
                )}
                <P small muted style={{ marginTop: 16 }}>
                  Fermer un départ le retire de toutes vos offres. Les séances
                  déjà réservées restent confirmées.
                </P>
              </View>
            );
          }}
          onBooking={(id) => {
            setSelectedBooking(id);
            go("bookingDetail");
          }}
          onGroup={(id) => go("group-manage", id)}
          onDate={(date) => {
            go("config-native", "dates");
            setFocus(date);
          }}
          onExternal={(id) => go("external-session-native", id)}
          onConfigure={(section) =>
            section === "external"
              ? go("external-session-native")
              : go("config-native", section)
          }
        />
      );
    if (coachTab === "settings")
      content = (
        <DesktopSettings
          status={publicationStatus(store, activeCoach ?? "0")}
          published={configFor(store, activeCoach).published}
          onSelect={(section) => go("config-native", section)}
          onChecklist={() => go("checklist-native")}
          onPreview={() => {
            const own = coaches.find((c) => c.id === activeCoach);
            if (own) openProfile(own);
          }}
          onPrivacy={() => go("privacy-native")}
          disabled={busy || (live && market.pending > 0)}
          onPublication={() =>
            run(() => setStore(W.publish(store, activeCoach)))
          }
        />
      );
    // These existing views retain their shared client/revenue actions.
    if (
      ["clients", "activity"].includes(coachTab) &&
      React.isValidElement<{ children: React.ReactNode }>(content)
    ) {
      const parts = React.Children.toArray(content.props.children);
      content = <View>{parts.slice(1)}</View>;
    }
  }
  if (webWide && screen === "config")
    content = (
      <DesktopSettingsLayout
        current={config}
        disabled={busy || (live && market.pending > 0)}
        onSelect={(section) => go("config-native", section)}
      >
        {content}
      </DesktopSettingsLayout>
    );
  if (webWide && ["messages", "chat"].includes(screen) && store.account) {
    const detail =
      screen === "chat" ? (
        content
      ) : (
        <Section>
          <Eyebrow>VOS ÉCHANGES</Eyebrow>
          <H1 style={{ marginVertical: 16 }}>Une personne. Un fil.</H1>
          <P muted>
            Choisissez une conversation pour retrouver vos échanges et vos
            séances.
          </P>
        </Section>
      );
    content = (
      <View
        style={{ flexDirection: "row", flex: 1, minHeight: 550 }}
        testID="desktop-messages"
      >
        <View
          style={{ width: 320, borderRightWidth: 1, borderColor: t.border }}
        >
          <Section>
            <MessagesScreen
              store={store}
              drafts={messageDrafts.drafts}
              listState={messageList}
              onListChange={(value) => {
                if (value.page !== messageList.page) scroll.current?.scrollTo({ y: 0, animated: false });
                setMessageList(value);
              }}
              onOpen={(c) => {
                const saved = messageDrafts.drafts[c.id]?.booking;
                setSelectedBooking(
                  c.bookings.some((b) => b.id === saved)
                    ? saved!
                    : c.booking.id,
                );
                go("chat");
              }}
            />
          </Section>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>{detail}</View>
      </View>
    );
  }
  if (webWide && screen === "team" && store.staff && !webTeamSupport)
    content = (
      <TeamReviewWorkspace
        store={store}
        setStore={setStore}
        message={setNotice}
        onSupport={() => setWebTeamSupport(true)}
      />
    );
  if (webWide && screen === "team" && webTeamSupport)
    content = (
      <>
        <Section>
          <TextButton onPress={() => setWebTeamSupport(false)}>
            ← Revenir aux dossiers
          </TextButton>
          <CompleteFlows {...flowProps} screen="team" teamSection="support" />
        </Section>
      </>
    );
  if (live && screen === "team") {
    if (!store.teamAccess)
      content = (
        <Section>
          <Note>Cet espace est réservé à l’équipe habilitée.</Note>
        </Section>
      );
    else if (!store.teamAccess.unlocked)
      content = <TeamSecurity onVerified={market.refresh} />;
    else if (
      store.teamAccess.role === "support" ||
      (store.teamAccess.role === "admin" && webTeamSupport)
    )
      content = (
        <Section>
          {store.teamAccess.role === "admin" && (
            <TextButton onPress={() => setWebTeamSupport(false)}>
              ← Revenir aux dossiers
            </TextButton>
          )}
          <CompleteFlows {...flowProps} screen="team" teamSection="support" />
        </Section>
      );
    else
      content = (
        <ConnectedTeamWorkspace
          onNavigate={() =>
            requestAnimationFrame(() =>
              scroll.current?.scrollTo({ y: 0, animated: false }),
            )
          }
          canReleaseOthers={store.teamAccess.role === "admin"}
          onChanged={market.refresh}
          message={setNotice}
          onSupport={
            store.teamAccess.role === "admin"
              ? () => setWebTeamSupport(true)
              : undefined
          }
        />
      );
  }
  const entryScreen = [
    "welcome",
    "login",
    "code",
    "completeAccount",
    "onboarding",
  ].includes(screen);
  const authTransition =
    live &&
    !market.leaving &&
    (market.authReturning ||
      (!!market.session &&
        (!market.profileReady ||
          ["welcome", "login", "code"].includes(screen) ||
          (screen === "completeAccount" && !!store.account))) ||
      (busy && ["login", "code", "completeAccount"].includes(screen)));
  if (authTransition) {
    sticky = null;
    content = (
      <Section
        style={{ flex: 1, justifyContent: "center", paddingVertical: 64 }}
      >
        <Wordmark />
        {!market.profileError && (
          <ActivityIndicator
            color={t.ink}
            style={{ alignSelf: "flex-start", marginTop: 32 }}
          />
        )}
        <H1 style={{ marginTop: 24, marginBottom: 12 }}>
          {market.profileError
            ? "Reprenons la connexion."
            : market.session
              ? "Votre espace arrive."
              : "Connexion en cours."}
        </H1>
        <View accessibilityLiveRegion="polite">
          <P muted>
            {market.profileError
              ? "Votre connexion est confirmée, mais votre espace n’a pas pu être chargé."
              : market.session
                ? "Nous préparons vos informations et vos séances."
                : "Nous attendons la confirmation de votre connexion."}
          </P>
        </View>
        {!!market.profileError && (
          <Button
            style={{ marginTop: 24 }}
            disabled={busy}
            onPress={() =>
              run(async () => {
                await market.refresh();
              })
            }
          >
            Réessayer
          </Button>
        )}
        {!!market.session && (
          <TextButton
            onPress={() =>
              run(async () => {
                await market.signOut();
                go("welcome");
              })
            }
          >
            Revenir à l’accueil
          </TextButton>
        )}
      </Section>
    );
  }
  if (webWide && entryScreen) {
    const form =
      screen === "welcome" &&
      React.isValidElement<{ children: React.ReactNode }>(content)
        ? React.Children.toArray(content.props.children)
        : null;
    // Welcome was augmented with a demo footer: retain the underlying choice form.
    let entryContent: React.ReactNode = content;
    if (screen === "welcome" && !authTransition) {
      const welcome = form?.[0];
      const original =
        React.isValidElement<{ children: React.ReactNode }>(welcome) &&
        welcome.type === React.Fragment
          ? welcome
          : content;
      if (React.isValidElement<{ children: React.ReactNode }>(original)) {
        const parts = React.Children.toArray(original.props.children);
        entryContent = parts.slice(1);
      }
    }
    content = (
      <DesktopEntry coach={role === "coach"}>{entryContent}</DesktopEntry>
    );
  }
  // Every secondary screen retains a way out, including unavailable data states.
  const pageTitle =
    barTitle[screen] ?? (!rootScreens.includes(screen) ? "Partant" : undefined);
  if (!content)
    content = (
      <Section>
        {empty(
          "Cet écran n’est plus disponible.",
          "Retrouvez vos séances ou poursuivez depuis votre espace.",
          store.account?.role === "coach"
            ? "Revenir à mon agenda"
            : "Revenir à l’exploration",
          leaveToMain,
        )}
      </Section>
    );
  const body = (
    <SaveFeedbackContext.Provider
      value={{ pending: live ? market.pending : 0, ...market.saveResult, live }}
    >
      <View
        pointerEvents={market.leaving ? "none" : "auto"}
        style={[
          styles.device,
          {
            flex: 1,
            width: "100%",
            maxWidth: Platform.OS === "web" && !webWide ? 740 : undefined,
            alignSelf: "center",
          },
        ]}
      >
        {pageTitle && !authTransition && (
          <Pagebar
            title={pageTitle}
            onBack={back}
            disabled={busy || (live && market.pending > 0)}
            onHome={
              screen === "confirmation" ||
              screen === "payment" ||
              (["profile", "login"].includes(screen) &&
                history.current.at(-1)?.screen ===
                  mainScreen(store.account?.role))
                ? undefined
                : leaveToMain
            }
            homeLabel={
              store.account?.role === "coach"
                ? "Revenir à mon agenda"
                : "Revenir à l’exploration"
            }
            right={
              screen === "profile" && coach ? (
                <IconButton
                  name="heart"
                  filled={store.favorites.includes(coach.id)}
                  label="Ajouter ou retirer des favoris"
                  onPress={() => favorite(coach.id)}
                />
              ) : undefined
            }
          />
        )}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            ref={scroll}
            testID="product-scroll"
            scrollEventThrottle={16}
            onScroll={(event) => {
              if (
                screen === "notifications" &&
                notificationRestore.current === null
              )
                notificationOffset.current = Math.max(
                  0,
                  event.nativeEvent.contentOffset.y,
                );
            }}
            onContentSizeChange={() => {
              if (screen === "notifications") restoreNotificationScroll();
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {market.ready ? (
              content
            ) : (
              <ActivityIndicator style={{ margin: 50 }} />
            )}
          </ScrollView>
          {sticky}
        </KeyboardAvoidingView>
        {!authTransition && !webWide && (bottom || coachBottom) && (
          <View
            style={styles.bottomNav}
            accessibilityRole="tablist"
            accessibilityLabel={
              coachBottom ? "Navigation coach" : "Navigation client"
            }
          >
            {(coachBottom ? coachTabs : navItems).map(([id, icon, title]) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{
                  selected: coachBottom
                    ? screen === "coach" && coachTab === id
                    : screen === id,
                }}
                key={id}
                accessibilityLabel={!coachBottom && id === "account" && unreadMessages + unread > 0
                  ? `${title}, ${unreadMessages} message${unreadMessages > 1 ? "s" : ""} non lu${unreadMessages > 1 ? "s" : ""}, ${unread} notification${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}` : title}
                onPress={() => {
                  if (busy || (live && market.pending > 0)) return;
                  go(coachBottom ? "coach" : id);
                  if (coachBottom) setCoachTab(id);
                }}
                style={styles.navItem}
              >
                {!coachBottom && id === "account" && unreadMessages + unread > 0 && (
                  <View testID="account-unread-badge" accessible={false} style={{ position: "absolute", right: 8, top: 0, borderRadius: t.pill, backgroundColor: t.ink, minWidth: 18, paddingHorizontal: 4, alignItems: "center" }}>
                    <P small style={{ color: t.white, fontSize: 10, lineHeight: 16 }}>{unreadMessages + unread > 99 ? "99+" : unreadMessages + unread}</P>
                  </View>
                )}
                <Icon
                  name={icon}
                  color={
                    (
                      coachBottom
                        ? screen === "coach" && coachTab === id
                        : screen === id
                    )
                      ? t.ink
                      : t.muted
                  }
                />
                <P
                  style={{
                    fontSize: 12,
                    lineHeight: 17,
                    color: (
                      coachBottom
                        ? screen === "coach" && coachTab === id
                        : screen === id
                    )
                      ? t.ink
                      : t.muted,
                    fontFamily: (
                      coachBottom
                        ? screen === "coach" && coachTab === id
                        : screen === id
                    )
                      ? t.bold
                      : t.font,
                  }}
                >
                  {title}
                </P>
              </Pressable>
            ))}
          </View>
        )}
        {!webWide &&
          (store.staff || store.teamAccess) &&
          (screen === "account" ||
            (screen === "coach" && coachTab === "settings")) && (
            <TextButton onPress={() => go("team")}>Espace équipe</TextButton>
          )}
        <View pointerEvents="none" style={notice && (!live || market.pending === 0) ? styles.toast : { position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
          <LiveMessage message={!live || market.pending === 0 ? notice : ""} style={{ fontSize: 14, color: t.white }} />
        </View>
        {((busy && !authTransition) || market.leaving) && (
          <View
            style={{
              position: "absolute",
              top: 8,
              right: 8,
              padding: 8,
              backgroundColor: "#fff",
              borderRadius: 20,
            }}
          >
            <ActivityIndicator color={t.ink} />
          </View>
        )}
      </View>
    </SaveFeedbackContext.Provider>
  );
  return (
    <SafeAreaView
      edges={webWide ? [] : ["top", "bottom"]}
      style={{
        flex: 1,
        backgroundColor: webWide
          ? t.desktop
          : ["welcome", "explore", "coach"].includes(screen)
            ? t.ink
            : "#fff",
      }}
    >
      <StatusBar
        style={
          !webWide && ["welcome", "explore", "coach"].includes(screen)
            ? "light"
            : "dark"
        }
      />
      {webWide ? (
        <DesktopShell
          role={store.account?.role === "coach" ? "coach" : "client"}
          activeItem={
            (screen === "coach"
              ? coachTab
              : screen === "config"
                ? "settings"
                : screen === "chat"
                  ? "messages"
                  : screen === "account-native"
                    ? "account"
                    : screen === "support-native"
                      ? "help"
                      : screen) as DesktopNavItem
          }
          title={
            screen === "coach"
              ? ({
                  agenda: "Agenda",
                  clients: "Mes clients",
                  activity: "Mon activité",
                  settings: "Mes réglages",
                }[coachTab] ?? "Mon espace")
              : screen === "config"
                ? "Réglages coach"
                : screen === "team"
                  ? "Espace équipe"
                  : ({
                      explore: "Explorer",
                      favorites: "Mes favoris",
                      bookings: "Mes séances",
                      account: "Mon espace",
                      welcome: "Bienvenue",
                      login: "Connexion",
                      messages: "Messages",
                      chat: "Messages",
                      notifications: "Notifications",
                    }[screen] ??
                    pageTitle ??
                    "Partant")
          }
          userName={store.account?.name}
          accountLabel={!store.account ? "Se connecter" : undefined}
          staff={!!(store.staff || store.teamAccess)}
          teamLabel={
            store.teamAccess?.role === "support" ? "Assistance" : undefined
          }
          unreadCounts={{ messages: unreadMessages, notifications: unread }}
          navigationURL={(item) => {
            if (item === "team" || Platform.OS !== "web") return undefined;
            const route: ProductRoute = ["agenda", "clients", "activity", "settings"].includes(item)
              ? { view: "coach", tab: item }
              : { view: item === "help" ? "support-native" : item === "account"
                ? (!store.account ? "welcome" : store.account.role === "coach" ? "account-native" : "account") : item };
            return productRouteURL(window.location.href, route);
          }}
          navigationDisabled={
            authTransition || busy || (live && market.pending > 0)
          }
          contentWidth={
            entryScreen ||
            [
              "explore",
              "coach",
              "config",
              "messages",
              "chat",
              "team",
              "profile",
              "checkout",
            ].includes(screen)
              ? "wide"
              : ["setup", "payment", "confirmation"].includes(screen)
                ? "form"
                : "reading"
          }
          sidebarFooter={
            !live ? (
              <P small muted>
                Démonstration · données fictives
              </P>
            ) : undefined
          }
          onNavigate={(item) => {
            if (busy || (live && market.pending > 0)) return;
            if (["agenda", "clients", "activity", "settings"].includes(item)) {
              go("coach");
              setCoachTab(item);
            } else if (item === "help") go("support-native");
            else if (item === "account")
              go(
                store.account
                  ? store.account.role === "coach"
                    ? "account-native"
                    : "account"
                  : "welcome",
              );
            else {
              if (item === "team") setWebTeamSupport(false);
              go(item);
            }
          }}
        >
          {body}
        </DesktopShell>
      ) : (
        body
      )}
      <AvailabilityRangeDetails
        store={store}
        onSelect={setSelectedRange}
        selection={
          store.account?.role === "coach" &&
          selectedRange?.coach === activeCoach
            ? selectedRange
            : null
        }
        onClose={() => setSelectedRange(null)}
        onDate={(date) => {
          setSelectedRange(null);
          go("config-native", "dates");
          setFocus(date);
        }}
        onOffers={() => {
          setSelectedRange(null);
          go("config-native", "offers");
        }}
        onGroup={(id) => {
          setSelectedRange(null);
          go("group-manage", id);
        }}
      />
      <Dialog
        title={modalTitles[modal] ?? ""}
        open={!!modal}
        onClose={() => setModal("")}
      >
        {modalBody}
      </Dialog>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  device: {
    backgroundColor: "#fff",
    overflow: "hidden",
    flexDirection: "column",
  },
  entryHero: {
    backgroundColor: t.ink,
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 34,
    overflow: "hidden",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
    minHeight: 300,
  },
  top: { backgroundColor: t.ink, paddingHorizontal: 24, paddingBottom: 32 },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingTop: 9,
    paddingHorizontal: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderColor: "#eee",
  },
  navItem: {
    minWidth: 65,
    minHeight: 46,
    paddingVertical: 3,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  card: {
    marginHorizontal: 24,
    marginBottom: 28,
    paddingBottom: 25,
    borderBottomWidth: 1,
    borderColor: t.border,
  },
  photoBadge: {
    position: "absolute",
    bottom: 12,
    left: 12,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  slot: {
    backgroundColor: "#f1f1f1",
    borderRadius: 7,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    backgroundColor: t.fog,
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 9,
    gap: 5,
  },
  dateButton: {
    borderRadius: 10,
    minWidth: 50,
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 6,
    gap: 6,
    backgroundColor: t.fog,
  },
  empty: {
    paddingVertical: 44,
    paddingHorizontal: 24,
    gap: 16,
    alignItems: "center",
  },
  sticky: {
    paddingTop: 14,
    paddingHorizontal: 24,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
  },
  toast: {
    position: "absolute",
    bottom: 92,
    left: 20,
    right: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: t.ink,
    borderRadius: 12,
    zIndex: 30,
  },
});
