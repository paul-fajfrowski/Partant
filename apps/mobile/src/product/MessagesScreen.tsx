import { PagingControls } from "./PagingControls";
import React, { useEffect, useRef, useState } from "react";
import { View, Pressable, TextInput } from "react-native";
import { H2, P, Row, Photo, Field, Button, TextButton } from "./ui";
import { tokens as t } from "./tokens";
import { notificationGroup, sessionDate } from "./notifications";
import type { Booking, Store } from "./model";
import {
  conversations,
  receipts,
  type Conversation,
  type ReadReceipt,
} from "./messaging";
import type { MessageDraft } from "./useMessageDrafts";
const clock = (stamp?: number) =>
  stamp
    ? new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        hour: "2-digit",
        minute: "2-digit",
      }).format(stamp)
    : "Heure non renseignée";
const dateLabel = (stamp?: number) => {
  const label = notificationGroup({
    id: "date",
    recipient: "",
    booking: "",
    body: "",
    read: true,
    createdAt: stamp,
  });
  return label === "Cette semaine"
    ? new Intl.DateTimeFormat("fr-FR", {
        timeZone: "Europe/Paris",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(stamp)
    : label;
};
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function Portrait({ thread }: { thread: Conversation }) {
  return thread.photo || thread.photoIndex !== null ? (
    <Photo
      uri={thread.photo}
      index={thread.photoIndex}
      height={48}
      style={{ width: 48, borderRadius: 24 }}
      label={`Portrait de ${thread.name}`}
    />
  ) : (
    <View
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: t.fog,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <P bold>
        {thread.name
          .split(" ")
          .slice(0, 2)
          .map((x) => x[0])
          .join("")}
      </P>
    </View>
  );
}
export function MessagesScreen({
  store,
  drafts,
  onOpen,
  listState,
  onListChange,
}: {
  store: Store;
  drafts: Record<string, MessageDraft>;
  onOpen: (c: Conversation) => void;
  listState: { query: string; page: number };
  onListChange: (value: { query: string; page: number }) => void;
}) {
  const { query, page } = listState;
  const all = conversations(store),
    shown = all.filter((c) => fold(c.name).includes(fold(query.trim())));
  const pages = Math.max(1, Math.ceil(shown.length / 20));
  const currentPage = Math.min(page, pages - 1);
  return (
    <>
      <H2>
        {all.length ? "Gardons le lien." : "La conversation commence ici."}
      </H2>
      <P muted style={{ marginTop: 10, marginBottom: 22 }}>
        Tous vos échanges avec une personne, dans une seule conversation.
      </P>
      {!!all.length && (
        <Field
          label="Rechercher une conversation"
          value={query}
          onChange={(value) => onListChange({ query: value, page: 0 })}
          placeholder="Un prénom, un nom"
        />
      )}
      {!all.length && (
        <P muted>Vos échanges apparaîtront après une première réservation.</P>
      )}
      {!!all.length && !shown.length && (
        <P muted>Aucune conversation ne correspond à ce nom.</P>
      )}
      {shown.slice(currentPage * 20, (currentPage + 1) * 20).map((c) => {
        const draft = drafts[c.id],
          latest = c.latest,
          stamp = latest?.createdAt;
        return (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={c.name}
            testID={`conversation-${c.coachId}-${c.clientId}`}
            onPress={() => onOpen(c)}
            style={({ pressed }) => ({
              paddingVertical: 18,
              borderBottomWidth: 1,
              borderBottomColor: t.border,
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <Row style={{ gap: 12, alignItems: "flex-start" }}>
              <Portrait thread={c} />
              <View style={{ flex: 1 }}>
                <Row between style={{ gap: 8 }}>
                  <P bold={c.unread > 0} style={{ flex: 1 }}>
                    {c.name}
                  </P>
                  <P small muted>
                    {stamp
                      ? dateLabel(stamp) === "Aujourd’hui"
                        ? clock(stamp)
                        : dateLabel(stamp)
                      : latest
                        ? "Historique"
                        : ""}
                  </P>
                </Row>
                <P small muted style={{ marginTop: 5 }} numberOfLines={2}>
                  {draft?.outgoing
                    ? (draft.outgoing.status === "failed"
                        ? "Envoi à vérifier · "
                        : "Envoi en cours · ") + draft.outgoing.text
                    : draft?.text
                      ? "Brouillon · " + draft.text
                      : latest
                        ? (latest.who === store.account?.id ? "Vous : " : "") +
                          latest.text
                        : "Commencer la conversation"}
                </P>
                <Row between style={{ marginTop: 6 }}>
                  <P small muted>
                    {c.bookings.length} séance{c.bookings.length > 1 ? "s" : ""}
                  </P>
                  {c.unread > 0 && (
                    <P small bold>
                      {c.unread} non lu{c.unread > 1 ? "s" : ""} · Nouveau
                      message
                    </P>
                  )}
                </Row>
              </View>
            </Row>
          </Pressable>
        );
      })}
      <PagingControls label="Conversations" page={currentPage} pages={pages} onChange={(page) => onListChange({ query, page })} />
    </>
  );
}
export function ConversationScreen({
  store,
  thread,
  entry,
  draft,
  ready,
  storageError,
  onEdit,
  onSend,
  onRead,
  onBooking,
  onScrollEnd,
}: {
  store: Store;
  thread: Conversation;
  entry: Booking;
  draft: MessageDraft;
  ready: boolean;
  storageError: string;
  onEdit: (text: string, booking: string) => void;
  onSend: (booking: string, retry?: boolean) => Promise<void>;
  onRead: (booking: string, seen: ReadReceipt[]) => Promise<void>;
  onBooking: (id: string) => void;
  onScrollEnd: () => void;
}) {
  const [readError, setReadError] = useState(false),
    [readRevision, setReadRevision] = useState(0);
  const reading = useRef(false);
  const [showSessions, setShowSessions] = useState(false);
  const booking = thread.bookings.find((b) => b.id === draft.booking) ?? entry;
  // Keep the historical page anchored when a new message arrives. Only the current
  // window is rendered and acknowledged; hidden messages must remain unread.
  const [historyEnd, setHistoryEnd] = useState<string | null>(null);
  useEffect(() => setHistoryEnd(null), [thread.id, store.account?.id]);
  const anchor = historyEnd ? thread.messages.findIndex((m) => m.key === historyEnd) : -1;
  const end = anchor >= 0 ? anchor + 1 : thread.messages.length;
  const start = Math.max(0, end - 40);
  const visibleMessages = thread.messages.slice(start, end);
  const visibleKeys = new Set(visibleMessages.map((m) => m.id ?? m.key));
  const readKey = visibleMessages
    .filter((m) => m.who !== store.account?.id && !m.readBy?.includes(store.account!.id))
    .map((m) => m.key).join("|") + store.notices.filter((n) =>
      n.recipient === store.account?.id && !n.read && n.event === "message" &&
      thread.bookings.some((b) => b.id === n.booking) &&
      (n.messageId ? visibleKeys.has(n.messageId) : start === 0 && end === thread.messages.length)
    ).map((n) => n.id).join("|");
  async function markRead() {
    if (reading.current) return;
    reading.current = true;
    try {
      await onRead(entry.id, receipts({ ...thread, messages: visibleMessages }).filter((r) => r.keys.length));
      setReadError(false);
      setReadRevision((n) => n + 1);
    } catch {
      setReadError(true);
    } finally {
      reading.current = false;
    }
  }
  useEffect(() => {
    if (readKey) void markRead();
  }, [thread.id, readKey, readRevision]);
  useEffect(() => {
    if (thread.messages.length) onScrollEnd();
  }, [thread.id]);
  const outgoing = draft.outgoing,
    visiblePending =
      outgoing && !thread.messages.some((m) => m.id === outgoing.id);
  let previous = "";
  return (
    <>
      <Row style={{ gap: 12, marginBottom: 20 }}>
        <Portrait thread={thread} />
        <View style={{ flex: 1 }}>
          <H2>{thread.name}</H2>
          <P small muted>
            Conversation privée
          </P>
        </View>
      </Row>
      <TextButton onPress={() => setShowSessions(!showSessions)}>
        {showSessions ? "Masquer nos séances" : "Voir nos séances"}
      </TextButton>
      {showSessions && (
        <View style={{ marginBottom: 20 }}>
          {thread.bookings.map((b) => (
            <Pressable
              key={b.id}
              accessibilityRole="button"
              accessibilityLabel={`Voir la séance : ${sessionDate(b.day, b.time)}`}
              onPress={() => onBooking(b.id)}
              style={{
                paddingVertical: 14,
                borderBottomWidth: 1,
                borderBottomColor: t.border,
              }}
            >
              <P bold>{b.serviceName}</P>
              <P small muted>
                {sessionDate(b.day, b.time)}
                {b.status === "cancelled"
                  ? " · Annulée"
                  : b.status === "completed"
                    ? " · Terminée"
                    : ""}
              </P>
            </Pressable>
          ))}
        </View>
      )}
      {!thread.messages.length && (
        <P muted style={{ marginVertical: 20 }}>
          Un objectif à préciser ou une question pratique ? Échangez ici.
        </P>
      )}
      {start > 0 && <TextButton onPress={() => setHistoryEnd(thread.messages[start - 1].key)}>Voir les messages précédents</TextButton>}
      {end < thread.messages.length && <TextButton onPress={() => { setHistoryEnd(null); onScrollEnd(); }}>Revenir aux derniers messages</TextButton>}
      {thread.messages.slice(0, start).some((m) => m.who !== store.account?.id && !m.readBy?.includes(store.account!.id)) && (
        <P small muted>Des messages non lus se trouvent plus haut dans l’historique.</P>
      )}
      {visibleMessages.map((m) => {
        const group = dateLabel(m.createdAt),
          heading = group !== previous;
        previous = group;
        const mine = m.who === store.account?.id;
        return (
          <React.Fragment key={m.key}>
            {heading && (
              <P
                small
                muted
                style={{ textAlign: "center", marginVertical: 18 }}
              >
                {group === "Historique"
                  ? "Historique · dates non renseignées"
                  : group}
              </P>
            )}
            <View
              testID={m.id ? `message-${m.id}` : undefined}
              style={{
                backgroundColor: mine ? t.ink : t.fog,
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 18,
                alignSelf: mine ? "flex-end" : "flex-start",
                maxWidth: "90%",
                marginBottom: 12,
              }}
            >
              <P style={{ color: mine ? t.white : t.ink, fontSize: 15 }}>
                {m.text}
              </P>
              <P
                small
                style={{
                  color: mine ? "#dedede" : t.muted,
                  fontSize: 11,
                  marginTop: 7,
                }}
              >
                {clock(m.createdAt)}
                {mine
                  ? ` · ${m.readBy?.some((id) => id !== m.who) ? "Lu" : "Envoyé"}`
                  : ""}
              </P>
            </View>
          </React.Fragment>
        );
      })}
      {end < thread.messages.length && <TextButton onPress={() => setHistoryEnd(thread.messages[Math.min(thread.messages.length, end + 40) - 1].key)}>Voir les messages suivants</TextButton>}
      {visiblePending && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            alignSelf: "flex-end",
            maxWidth: "90%",
            backgroundColor: t.fog,
            borderRadius: 18,
            padding: 16,
            marginVertical: 12,
          }}
        >
          <P>{outgoing.text}</P>
          <P small muted style={{ marginTop: 8 }}>
            {outgoing.status === "sending"
              ? "Envoi en cours…"
              : (outgoing.error ?? "Envoi non confirmé.")}
          </P>
          {outgoing.status === "failed" && (
            <TextButton
              onPress={() =>
                void onSend(outgoing.booking, true).then(onScrollEnd)
              }
            >
              Réessayer l’envoi
            </TextButton>
          )}
        </View>
      )}
      {readError && (
        <TextButton onPress={() => void markRead()}>
          Synchroniser la lecture
        </TextButton>
      )}
      <P small muted style={{ marginTop: 12, marginBottom: 8 }}>
        Votre message
      </P>
      <TextInput
        accessibilityLabel="Votre message"
        value={draft.text}
        onChangeText={(text) => onEdit(text, booking.id)}
        editable={ready}
        multiline
        maxLength={4000}
        placeholder="Écrivez votre message…"
        style={{
          borderWidth: 1,
          borderColor: t.border,
          borderRadius: 20,
          padding: 16,
          minHeight: 100,
          fontFamily: t.font,
          fontSize: 16,
          color: t.ink,
          textAlignVertical: "top",
          marginBottom: 14,
        }}
      />
      <Button
        disabled={!ready || !draft.text.trim() || !!outgoing}
        onPress={() => { setHistoryEnd(null); void onSend(booking.id).then(onScrollEnd); }}
      >
        Envoyer
      </Button>
      {!!storageError && (
        <P small muted style={{ marginTop: 12 }}>
          {storageError}
        </P>
      )}
      <P small muted style={{ marginTop: 16 }}>
        Votre message reste privé entre vous et {thread.name.split(" ")[0]}, y
        compris pour un cours collectif.
      </P>
    </>
  );
}
