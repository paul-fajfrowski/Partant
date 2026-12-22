import { offerReadiness } from "./offerReadiness";
import { offerErrors } from "./experience";
import { useLocalBack } from "./BackNavigation";
import { AvailabilityWeekEditor } from "./AvailabilityWeekEditor";
import { CoachVerification } from "./CoachVerification";
import { selectedPractices } from "./verification";
import { SectorPicker } from "./SectorPicker";
import { PushSettings } from "./PushSettings";
import { CalendarConnections } from "./CalendarConnections";
import {
  AvailabilityIntervals,
  intervalSummary,
} from "./AvailabilityIntervals";
import { CoachPlacesEditor } from "./CoachPlacesEditor";
import { validateLocations } from "./locations";
import React, { useEffect, useRef, useState, useContext } from "react";
import { Platform, Pressable, View, Switch } from "react-native";
import {
  Store,
  Coach,
  Offer,
  allCoaches,
  configFor,
  coachAccountId,
  addDays,
  today,
  validateIntervals,
  mins,
  overlap,
  offerFormats,
  coachLocations,
  locationLabel,
} from "./model";
import type { CoachSettings, Interval } from "./extendedTypes";
import {
  saveCoach,
  saveSettings,
  saveOffer,
  uid,
  publicationIssues,
} from "./workflows";
import { choosePhoto, chooseDocument, openDocument } from "./deviceFiles";
import {
  Button,
  Dialog,
  Chip,
  Field,
  H1,
  H2,
  Note,
  P,
  Photo,
  Row,
  Rule,
  Select,
  Setting,
  TextButton,
  Eyebrow,
  SaveFeedbackContext,
} from "./ui";
import reference from "../reference/prototype.json";
export const euro = (n: number) =>
  `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Row between style={{ minHeight: 56, gap: 12 }}>
      <P style={{ flex: 1 }}>{label}</P>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: "#ddd", true: "#141414" }}
        thumbColor="#fff"
        {...(Platform.OS === "web" ? { activeThumbColor: "#fff" } : {})}
      />
    </Row>
  );
}
export type FlowProps = {
  store: Store;
  setStore: React.Dispatch<React.SetStateAction<Store>>;
  commitStore?: (update: React.SetStateAction<Store>) => Promise<void>;
  coachId: string;
  bookingId: string;
  go: (s: string, focus?: string) => void;
  focus?: string;
  message: (s: string) => void;
  refresh?: () => Promise<unknown>;
  selectBooking: (id: string) => void;
  openCoach: (id: string) => void;
  choose: (coach: Coach, day: string, time: string, offer: Offer, format?: string, seats?: number) => void;
};
const sectionFields: Record<string, (keyof CoachSettings)[]> = {
  schedule: ["week", "weeklyConfigured"],
  dates: ["exceptions"],
  rules: ["notice", "horizon", "cancelHours"],
  places: ["locations", "studio", "studioAddress", "radius", "travelFee"],
  documents: ["dossier", "published"],
  payout: ["business", "payoutReady"],
  notifications: ["notifications"],
  preparation: ["preparation"],
  calendars: ["blocks"],
  blocks: ["blocks"],
};
export function CoachConfiguration(
  props: FlowProps & {
    section: string;
    initialDate?: string;
    saveAction?: React.MutableRefObject<(() => void) | null>;
    onDirtyChange?: (dirty: boolean) => void;
  },
) {
  const key = `${coachAccountId(props.store)}:${props.section}`;
  const [revision, setRevision] = useState(0),
    [discard, setDiscard] = useState(false);
  useLocalBack(discard, () => setDiscard(false), 20);
  useEffect(() => setDiscard(false), [key]);
  return (
    <>
      {props.store.coachDrafts?.[key] && (
        <>
          <TextButton onPress={() => setDiscard(true)}>
            Annuler mes modifications
          </TextButton>
          {discard && (
            <Note style={{ marginBottom: 20 }}>
              <P>Revenir aux réglages enregistrés de cette rubrique ?</P>
              <Button
                style={{ marginTop: 12 }}
                onPress={() => {
                  props.setStore((s) => {
                    const drafts = { ...s.coachDrafts };
                    delete drafts[key];
                    return { ...s, coachDrafts: drafts };
                  });
                  setRevision((v) => v + 1);
                  setDiscard(false);
                }}
              >
                Confirmer l’abandon
              </Button>
              <TextButton onPress={() => setDiscard(false)}>
                Continuer à modifier
              </TextButton>
            </Note>
          )}
        </>
      )}
      {props.section === "documents" ? (
        <CoachVerification key={key} {...props} />
      ) : (
        <ConfigurationEditor
          key={`${key}:${revision}:${props.initialDate ?? ""}`}
          {...props}
        />
      )}
    </>
  );
}
function ConfigurationEditor({
  store,
  setStore,
  coachId,
  section,
  initialDate,
  message,
  go,
  saveAction,
  onDirtyChange,
  refresh,
}: FlowProps & {
  section: string;
  initialDate?: string;
  saveAction?: React.MutableRefObject<(() => void) | null>;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const actual = coachAccountId(store),
    c = allCoaches(store).find((c) => c.id === actual)!;
  const draftKey = `${actual}:${section}`;
  const savedDraft = store.coachDrafts?.[draftKey];
  const [cfg, setCfg] = useState<CoachSettings>(() => ({
    ...configFor(store, actual),
    ...savedDraft?.cfg,
  }));
  const [profile, setProfile] = useState<Coach>(savedDraft?.profile ?? c);
  const [error, setError] = useState("");
  const [deleteException, setDeleteException] = useState(false);
  useLocalBack(deleteException, () => setDeleteException(false), 20);
  const [exceptionDay, setExceptionDay] = useState(
    initialDate ?? savedDraft?.form?.exceptionDay ?? addDays(today(), 1),
  );
  const [exceptionClosed, setExceptionClosed] = useState(
    (initialDate && initialDate !== savedDraft?.form?.exceptionDay
      ? undefined
      : savedDraft?.form?.exceptionClosed) ??
      (
        cfg.exceptions[exceptionDay] ??
        cfg.week[(new Date(exceptionDay + "T12:00:00").getDay() + 6) % 7]
      ).length === 0,
  );
  const [exception, setException] = useState<Interval[]>(
    (initialDate && initialDate !== savedDraft?.form?.exceptionDay
      ? undefined
      : savedDraft?.form?.exception) ??
      cfg.exceptions[exceptionDay] ??
      cfg.week[(new Date(exceptionDay + "T12:00:00").getDay() + 6) % 7],
  );
  const [blockDay, setBlockDay] = useState(
    savedDraft?.form?.blockDay ?? addDays(today(), 1),
  );
  const [blockStart, setBlockStart] = useState(
      savedDraft?.form?.blockStart ?? "",
    ),
    [blockEnd, setBlockEnd] = useState(savedDraft?.form?.blockEnd ?? ""),
    [blockTitle, setBlockTitle] = useState(
      savedDraft?.form?.blockTitle ?? "Rendez-vous personnel",
    );
  const [edit, setEdit] = useState<Offer>(
    savedDraft?.edit ?? {
      id: uid(),
      coach: actual,
      name: "",
      kind: "Individuel",
      duration: 60,
      price: 50,
      capacity: 1,
      active: true,
    },
  );
  const [offerEditing, setOfferEditing] = useState(!!savedDraft?.edit?.name);
  const [offerAttempts, setOfferAttempts] = useState(0);
  const fieldErrors = offerAttempts ? offerErrors(edit) : {};
  const firstOfferError = Object.keys(fieldErrors)[0];
  useLocalBack(
    section === "offers" && offerEditing,
    () => setOfferEditing(false),
    30,
  );
  const changedFields = sectionFields[section] ?? [];
  const dirty =
    changedFields.some(
      (key) =>
        JSON.stringify(cfg[key]) !==
        JSON.stringify(configFor(store, actual)[key]),
    ) ||
    (section === "schedule" && !cfg.weeklyConfigured);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  const form = {
    exceptionDay,
    exceptionClosed,
    exception,
    blockDay,
    blockStart,
    blockEnd,
    blockTitle,
  };
  const initialDraft = useRef(JSON.stringify({ cfg, profile, edit, form }));
  const flushDraft = useRef<() => void>(() => {});
  const feedbackState = useContext(SaveFeedbackContext);
  const seenFailure = useRef(feedbackState.failure);
  const offerSave = useRef<{ success: number; failure: number } | null>(null);
  const finishOffer = () => {
    initialDraft.current = JSON.stringify({ cfg, profile, edit, form });
    flushDraft.current = () => {};
    setOfferAttempts(0);
    setOfferEditing(false);
  };
  useEffect(() => {
    if (!offerSave.current) return;
    if (feedbackState.failure !== offerSave.current.failure) {
      offerSave.current = null;
      return;
    }
    if (
      feedbackState.success > offerSave.current.success &&
      feedbackState.pending === 0
    ) {
      offerSave.current = null;
      finishOffer();
    }
  }, [feedbackState.success, feedbackState.failure, feedbackState.pending]);

  useEffect(() => {
    if (feedbackState.failure !== seenFailure.current) {
      seenFailure.current = feedbackState.failure;
      initialDraft.current = "";
      flushDraft.current();
    }
  }, [feedbackState.failure]);
  useEffect(() => () => flushDraft.current(), []);
  useEffect(() => {
    const signature = JSON.stringify({ cfg, profile, edit, form });
    const persist = () => {
      if (signature === initialDraft.current) return;
      const fields = sectionFields[section] ?? [];
      const partial = Object.fromEntries(fields.map((k) => [k, cfg[k]]));
      setStore((s) => ({
        ...s,
        coachDrafts: {
          ...s.coachDrafts,
          [draftKey]: {
            cfg: partial,
            form,
            ...(["profile", "places"].includes(section) ? { profile } : {}),
            ...(section === "offers" ? { edit } : {}),
          },
        },
      }));
    };
    flushDraft.current = persist;
    const timer = setTimeout(persist, 450);
    return () => clearTimeout(timer);
  }, [
    cfg,
    profile,
    edit,
    exceptionDay,
    exceptionClosed,
    exception,
    blockDay,
    blockStart,
    blockEnd,
    blockTitle,
  ]);
  const commit = (next: Store) => {
    const drafts = { ...next.coachDrafts };
    delete drafts[draftKey];
    initialDraft.current = JSON.stringify({ cfg, profile, edit, form });
    setStore({ ...next, coachDrafts: drafts });
    setError("");
  };
  const run = (fn: () => void) => {
    try {
      setError("");
      fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vérifiez vos informations.");
      message(e instanceof Error ? e.message : "Vérifiez vos informations.");
    }
  };
  const save = (next = cfg) =>
    run(() => {
      const fields = sectionFields[section] ?? [];
      const merged = {
        ...configFor(store, actual),
        ...Object.fromEntries(fields.map((k) => [k, next[k]])),
      };
      initialDraft.current = JSON.stringify({ cfg: next, profile, edit, form });
      commit(saveSettings(store, actual, merged));
      initialDraft.current = JSON.stringify({ cfg: next, profile, edit, form });
      if (!store.connected) message("Réglages enregistrés.");
    });
  const [profileAttempts, setProfileAttempts] = useState(0);
  const profileErrors: Partial<Record<keyof Coach, string>> = {};
  if (profileAttempts) {
    if (!profile.name.trim()) profileErrors.name = "Indiquez votre nom public.";
    if (!profile.bio.trim())
      profileErrors.bio = "Présentez votre approche en quelques mots.";
    if (
      !Number.isFinite(profile.years) ||
      profile.years < 0 ||
      profile.years > 60
    )
      profileErrors.years = "Saisissez une expérience entre 0 et 60 ans.";
    if (!profile.cert.trim())
      profileErrors.cert = "Indiquez vos diplômes ou certifications.";
  }
  const firstProfileError = Object.keys(profileErrors)[0];
  const text = (label: string, key: keyof Coach, multi = false) => (
    <Field
      label={label}
      error={profileErrors[key]}
      focusRequest={firstProfileError === key ? profileAttempts : 0}
      value={String(profile[key] ?? "")}
      onChange={(v) => setProfile({ ...profile, [key]: v })}
      multiline={multi}
    />
  );
  const num = (label: string, key: "radius" | "travelFee") => (
    <Field
      label={label}
      value={String(cfg[key])}
      onChange={(v) => setCfg({ ...cfg, [key]: Number(v.replace(",", ".")) })}
      numeric
    />
  );
  const ownOffers = store.offers.filter((o) => o.coach === actual);
  const intervals = (list: Interval[], change: (list: Interval[]) => void) => (
    <AvailabilityIntervals
      list={list}
      offers={ownOffers}
      settings={{
        ...cfg,
        locations: cfg.locations ?? coachLocations(store, c),
      }}
      onChange={change}
    />
  );
  const dates = Array.from({ length: 90 }, (_, i) => {
    const d = addDays(today(), i);
    return [
      d,
      new Date(d + "T12:00:00").toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    ] as [string, string];
  });
  useEffect(() => {
    if (saveAction)
      saveAction.current = () =>
        save(section === "schedule" ? { ...cfg, weeklyConfigured: true } : cfg);
    return () => {
      if (saveAction) saveAction.current = null;
    };
  });
  const feedback = error ? (
    <Note style={{ marginVertical: 16 }}>{error}</Note>
  ) : null;
  if (section === "profile")
    return (
      <>
        {feedback}
        <Eyebrow>VOS RÉGLAGES</Eyebrow>
        <View style={{ height: 20 }} />
        {text("Nom public", "name")}
        <Select
          label="Discipline principale"
          value={profile.sport}
          items={Object.keys(reference.sportGoals).filter((s) => s !== "Tout")}
          onChange={(sport) => setProfile({ ...profile, sport })}
        />
        <TextButton onPress={() => go("config-native", "documents")}>
          Gérer mes pratiques et leurs justificatifs
        </TextButton>
        {text("Votre approche", "bio", true)}
        <Field
          label="Années d’expérience"
          error={profileErrors.years}
          focusRequest={firstProfileError === "years" ? profileAttempts : 0}
          value={Number.isFinite(profile.years) ? String(profile.years) : ""}
          numeric
          onChange={(v) =>
            setProfile({ ...profile, years: v.trim() ? Number(v) : NaN })
          }
        />
        {text("Diplômes et certifications", "cert")}
        {text("Langues parlées", "langs")}
        <H2>Votre photographie</H2>
        <Row wrap style={{ marginVertical: 18 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Choisir le portrait ${i + 1}`}
              key={i}
              onPress={() =>
                setProfile({ ...profile, photo: i, photoUri: undefined })
              }
              style={{
                borderWidth: profile.photo === i && !profile.photoUri ? 3 : 1,
                borderColor: "#141414",
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              <Photo index={i} height={90} style={{ width: 76 }} />
            </Pressable>
          ))}
        </Row>
        <Button
          light
          onPress={async () => {
            try {
              const uri = await choosePhoto(
                store.connected ? actual : undefined,
              );
              if (uri) setProfile({ ...profile, photoUri: uri });
            } catch (e) {
              message((e as Error).message);
            }
          }}
        >
          Importer votre photo
        </Button>
        <P small muted style={{ marginVertical: 14 }}>
          JPEG, PNG ou WebP · 600 Ko maximum.
        </P>
        {text("Votre phrase d’introduction", "quote")}
        {text("Votre méthode", "method", true)}
        <Field
          label="Spécialités (séparées par des virgules)"
          value={profile.tags.join(", ")}
          onChange={(v) =>
            setProfile({ ...profile, tags: v.split(",").map((s) => s.trim()) })
          }
        />
        <SectorPicker
          value={profile.area}
          onChange={(area) => setProfile({ ...profile, area })}
          suggestedAddress={
            Object.values(coachLocations(store, c)).find((l) => !!l.address)
              ?.address || profile.address
          }
        />
        <Button
          onPress={() =>
            run(() => {
              setProfileAttempts((n) => n + 1);
              if (
                !profile.name.trim() ||
                !profile.bio.trim() ||
                !profile.cert.trim() ||
                !Number.isFinite(profile.years) ||
                profile.years < 0 ||
                profile.years > 60
              )
                return;
              const { formats, place, address, ...profileFields } = profile;
              commit(saveCoach(store, actual, profileFields));
              if (profile.name !== c.name || profile.cert !== c.cert)
                message(
                  "Profil enregistré. Soumettez vos justificatifs actualisés pour la vérification.",
                );
              else if (!store.connected) message("Profil enregistré.");
            })
          }
        >
          Enregistrer
        </Button>
      </>
    );
  if (section === "offers")
    return (
      <>
        {feedback}
        <TextButton onPress={() => go("config-native", "schedule")}>
          Associer mes séances aux disponibilités
        </TextButton>
        {store.offers
          .filter((o) => o.coach === actual)
          .map((o) => {
            const readiness = offerReadiness(store, c, o);
            return (
            <View key={o.id}>
              <Setting
                title={o.name}
                description={`${o.duration} min · ${o.kind} · ${euro(o.price)}${o.kind === "Groupe" ? "/personne · " + o.capacity + " places" : ""} · ${readiness.label}`}
                onPress={() => {
                  setEdit({ ...o });
                  setOfferAttempts(0);
                  setOfferEditing(true);
                }}
              />
              {o.active && readiness.label !== "Réservable" && (
                <TextButton onPress={() => readiness.section === "publish"
                  ? go("coach") : go("config-native", readiness.section)}>
                  {readiness.action}
                </TextButton>
              )}
            </View>
          ); })}
        <Button
          style={{ marginTop: 20 }}
          onPress={() => {
            setEdit({
              id: uid(),
              coach: actual,
              name: "",
              kind: "Individuel",
              duration: 60,
              price: 50,
              capacity: 1,
              active: true,
            });
            setOfferAttempts(0);
            setOfferEditing(true);
          }}
        >
          Nouvelle offre
        </Button>
        {!!savedDraft?.edit?.name && !offerEditing && (
          <TextButton onPress={() => setOfferEditing(true)}>
            Reprendre mon brouillon
          </TextButton>
        )}
        <Dialog
          open={offerEditing}
          title={
            store.offers.some((o) => o.id === edit.id)
              ? "Modifier une séance"
              : "Créer une séance"
          }
          onClose={() => setOfferEditing(false)}
        >
          {feedback}
          <Field
            label="Nom de la séance"
            error={fieldErrors.name}
            focusRequest={firstOfferError === "name" ? offerAttempts : 0}
            value={edit.name}
            onChange={(name) => setEdit({ ...edit, name })}
          />
          <Select
            label="Pratique de cette séance"
            value={edit.discipline ?? c.sport}
            items={selectedPractices(c)}
            onChange={(discipline) => setEdit({ ...edit, discipline })}
          />
          <Select
            label="Format"
            value={edit.kind}
            items={["Individuel", "Duo", "Groupe"]}
            onChange={(kind) =>
              setEdit({
                ...edit,
                kind,
                capacity: kind === "Groupe" ? 6 : kind === "Duo" ? 2 : 1,
              })
            }
          />
          <Field
            label="Durée (minutes)"
            error={fieldErrors.duration}
            focusRequest={firstOfferError === "duration" ? offerAttempts : 0}
            value={Number.isFinite(edit.duration) ? String(edit.duration) : ""}
            numeric
            onChange={(v) =>
              setEdit({ ...edit, duration: v.trim() ? Number(v) : NaN })
            }
          />
          <Field
            label={
              edit.kind === "Groupe"
                ? "Prix par personne (€)"
                : "Prix de la séance (€)"
            }
            error={fieldErrors.price}
            focusRequest={firstOfferError === "price" ? offerAttempts : 0}
            value={Number.isFinite(edit.price) ? String(edit.price) : ""}
            numeric
            onChange={(v) =>
              setEdit({
                ...edit,
                price: v.trim() ? Number(v.replace(",", ".")) : NaN,
              })
            }
          />
          {edit.kind === "Groupe" && (
            <Field
              label="Nombre maximum de participants"
              error={fieldErrors.capacity}
              focusRequest={firstOfferError === "capacity" ? offerAttempts : 0}
              value={
                Number.isFinite(edit.capacity) ? String(edit.capacity) : ""
              }
              numeric
              onChange={(v) =>
                setEdit({ ...edit, capacity: v.trim() ? Number(v) : NaN })
              }
            />
          )}
          {edit.kind === "Groupe" && (
            <Select
              label="Niveau du cours"
              value={edit.level ?? "Tous niveaux"}
              items={["Tous niveaux", "Débutant", "Intermédiaire", "Confirmé"]}
              onChange={(level) => setEdit({ ...edit, level })}
            />
          )}
          <H2 style={{ marginVertical: 16 }}>Où proposer cette séance ?</H2>
          <P small muted>
            Choisissez les lieux autorisés pour cette prestation. Les adresses
            se règlent dans Lieux & déplacements.
          </P>
          {c.formats.map((f) => (
            <Toggle
              key={f}
              label={`${coachLocations(store, c)[f]?.type ?? f} · ${locationLabel(store, c, f)}`}
              value={offerFormats(c, edit).includes(f)}
              onChange={(checked) =>
                setEdit({
                  ...edit,
                  formats: checked
                    ? [...offerFormats(c, edit), f]
                    : offerFormats(c, edit).filter((x) => x !== f),
                })
              }
            />
          ))}
          <TextButton onPress={() => go("config-native", "places")}>
            Configurer mes lieux
          </TextButton>
          <Button
            onPress={() => {
              setOfferAttempts((n) => n + 1);
              if (Object.keys(offerErrors(edit)).length) return;
              run(() => {
                const next = saveOffer(store, edit);
                if (store.connected)
                  offerSave.current = {
                    success: feedbackState.success,
                    failure: feedbackState.failure,
                  };
                commit(next);
                if (!store.connected) finishOffer();
                if (!store.connected)
                  message(
                    "Offre enregistrée. Les cours déjà planifiés gardent leur tarif et capacité.",
                  );
              });
            }}
          >
            Enregistrer l’offre
          </Button>
          {store.offers.some((o) => o.id === edit.id) && (
            <TextButton
              onPress={() => {
                run(() => {
                  setStore(
                    saveOffer(store, {
                      ...store.offers.find((o) => o.id === edit.id)!,
                      active: !edit.active,
                    }),
                  );
                  setEdit({ ...edit, active: !edit.active });
                });
              }}
            >
              {edit.active ? "Mettre en pause" : "Activer"}
            </TextButton>
          )}
          <Note>
            Les réservations confirmées conservent leur prix et leur durée.
          </Note>
        </Dialog>
      </>
    );
  if (section === "places")
    return (
      <>
        {feedback}
        <CoachPlacesEditor
          sport={c.sport}
          locations={cfg.locations ?? coachLocations(store, c)}
          onChange={(locations) => setCfg({ ...cfg, locations })}
          onSave={() =>
            run(() => {
              const locations = validateLocations(
                cfg.locations ?? coachLocations(store, c),
              );
              const formats = Object.keys(locations);
              if (
                store.offers.some(
                  (o) =>
                    o.coach === actual &&
                    o.active &&
                    o.formats?.some((f) => !formats.includes(f)),
                )
              )
                throw Error(
                  "Ce lieu est associé à une prestation active. Retirez-le d’abord dans Séances & tarifs, puis enregistrez vos lieux.",
                );
              const physical = Object.values(locations).find(
                (p) => !["Domicile", "Visio"].includes(p.type),
              );
              const next = saveSettings(store, actual, {
                ...configFor(store, actual),
                locations,
                radius: locations.Domicile?.radius ?? cfg.radius,
                travelFee: locations.Domicile?.travelFee ?? cfg.travelFee,
              });
              commit({
                ...next,
                coachOverrides: {
                  ...next.coachOverrides,
                  [actual]: {
                    ...next.coachOverrides?.[actual],
                    formats,
                    place: physical?.name ?? Object.values(locations)[0].name,
                    address: physical?.address ?? "",
                  },
                },
              });
              message(
                "Lieux enregistrés. Associez-les à vos prestations dans Séances & tarifs.",
              );
            })
          }
        />
        <TextButton onPress={() => go("config-native", "offers")}>
          Associer mes lieux à mes séances
        </TextButton>
      </>
    );
  if (section === "schedule")
    return (
      <>
        {feedback}
        {JSON.stringify(cfg.week) !==
          JSON.stringify(configFor(store, actual).week) && (
          <View accessibilityLiveRegion="polite" style={{ marginBottom: 16 }}>
            <P bold small>
              Modifications non enregistrées
            </P>
            <P small muted>
              Enregistrez les réglages pour mettre ces horaires à disposition de
              vos clients.
            </P>
          </View>
        )}
        <AvailabilityWeekEditor
          showSave={!saveAction}
          settings={{
            ...cfg,
            locations: cfg.locations ?? coachLocations(store, c),
          }}
          offers={ownOffers}
          onChange={(week) => setCfg({ ...cfg, week })}
          onSave={() => save({ ...cfg, weeklyConfigured: true })}
          onSingleDate={() => go("config-native", "dates")}
        />
      </>
    );
  if (section === "dates")
    return (
      <>
        {feedback}
        <P muted style={{ marginBottom: 16 }}>
          Ces horaires remplacent votre semaine habituelle uniquement à la date
          choisie. Les séances réservées restent confirmées.
        </P>
        <H2 style={{ marginVertical: 20 }}>Modifier une seule date</H2>
        {Object.entries(cfg.exceptions).map(([d, list]) => (
          <Setting
            key={d}
            title={new Date(d + "T12:00:00").toLocaleDateString("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
            description={
              list
                .map((x) => intervalSummary(x, ownOffers, cfg.locations))
                .join(" · ") || "Indisponible"
            }
            onPress={() => {
              setExceptionDay(d);
              setExceptionClosed(!list.length);
              setException(
                list.length
                  ? list.map(([a, b, ids, venues]) => [
                      a,
                      b,
                      ids == null ? ids : [...ids],
                      venues == null ? venues : [...venues],
                    ])
                  : [["", ""]],
              );
              setDeleteException(false);
              message("Date sélectionnée.");
            }}
          />
        ))}
        <Select
          label="Date à modifier"
          value={exceptionDay}
          items={dates}
          onChange={(d) => {
            setExceptionDay(d);
            setDeleteException(false);
            const list =
              cfg.exceptions[d] ??
              cfg.week[(new Date(d + "T12:00:00").getDay() + 6) % 7];
            setExceptionClosed(list?.length === 0);
            setException(
              list?.length
                ? list.map(([a, b, ids, venues]) => [
                    a,
                    b,
                    ids == null ? ids : [...ids],
                    venues == null ? venues : [...venues],
                  ])
                : [["", ""]],
            );
          }}
        />
        <Toggle
          label="Fermer cette journée"
          value={exceptionClosed}
          onChange={setExceptionClosed}
        />
        {!exceptionClosed && intervals(exception, setException)}
        <Button
          light
          style={{ marginVertical: 20 }}
          onPress={() =>
            run(() => {
              const list = exceptionClosed ? [] : validateIntervals(exception);
              const next = {
                ...cfg,
                exceptions: { ...cfg.exceptions, [exceptionDay]: list },
              };
              setCfg(next);
              save(next);
            })
          }
        >
          {cfg.exceptions[exceptionDay]
            ? "Enregistrer cette date"
            : "Enregistrer cette date"}
        </Button>
        {cfg.exceptions[exceptionDay] && (
          <TextButton onPress={() => setDeleteException(true)}>
            Revenir aux horaires habituels
          </TextButton>
        )}
        {deleteException && (
          <Note>
            <P>
              Rétablir les horaires habituels du {exceptionDay} ? Les horaires
              habituels de ce jour s’appliqueront de nouveau.
            </P>
            <Button
              style={{ marginTop: 12 }}
              onPress={() => {
                const next = { ...cfg, exceptions: { ...cfg.exceptions } };
                delete next.exceptions[exceptionDay];
                setCfg(next);
                save(next);
                setDeleteException(false);
              }}
            >
              Confirmer la suppression
            </Button>
            <TextButton onPress={() => setDeleteException(false)}>
              Garder ces horaires
            </TextButton>
          </Note>
        )}
      </>
    );
  if (section === "rules")
    return (
      <>
        {feedback}
        <Eyebrow style={{ marginBottom: 20 }}>VOS RÉGLAGES</Eyebrow>
        {(
          [
            [
              "notice",
              "Délai minimum avant réservation",
              [1, 2, 6, 12, 24],
              "heures",
            ],
            [
              "horizon",
              "Ouverture du planning",
              [7, 14, 30, 60, 90],
              "jours à l’avance",
            ],
            [
              "cancelHours",
              "Annulation gratuite jusqu’à",
              [12, 24, 48],
              "heures avant",
            ],
          ] as const
        ).map(([key, label, values, suffix]) => (
          <Select
            key={key}
            label={label}
            value={String(cfg[key])}
            items={values.map((v) => [String(v), `${v} ${suffix}`])}
            onChange={(v) => setCfg({ ...cfg, [key]: Number(v) })}
          />
        ))}
        <Note>
          <P bold>Réservation automatique</P>
          <P small>
            Seuls vos créneaux éligibles sont vendus. Les règles d’annulation
            sont conservées sur chaque réservation.
          </P>
        </Note>
        {!saveAction && (
          <Button
            disabled={!dirty}
            style={{ marginTop: 24 }}
            onPress={() => save()}
          >
            Enregistrer les réglages
          </Button>
        )}
      </>
    );
  if (section === "preparation")
    return (
      <>
        {feedback}
        <H1>Une rencontre{"\n"}bien préparée.</H1>
        <P muted style={{ marginVertical: 20 }}>
          Ces consignes sont réservées aux clients ayant réservé une séance. Les
          séances déjà confirmées gardent leurs consignes.
        </P>
        {(
          [
            ["provided", "Matériel fourni"],
            ["bring", "À apporter"],
            ["meeting", "Point de rendez-vous et accès"],
            ["weather", "Votre solution en cas de météo défavorable"],
          ] as const
        ).map(([key, label]) => (
          <Field
            key={key}
            label={label}
            value={cfg.preparation[key]}
            multiline
            onChange={(v) =>
              setCfg({ ...cfg, preparation: { ...cfg.preparation, [key]: v } })
            }
          />
        ))}
        {!saveAction && (
          <Button disabled={!dirty} onPress={() => save()}>
            Enregistrer les consignes
          </Button>
        )}
      </>
    );
  if (section === "payout")
    return (
      <>
        {feedback}
        <Eyebrow style={{ marginBottom: 20 }}>VOS RÉGLAGES</Eyebrow>
        {(
          [
            [
              "name",
              store.connected
                ? "Nom professionnel"
                : "Nom professionnel de démonstration",
            ],
            [
              "email",
              store.connected
                ? "E-mail professionnel"
                : "E-mail de contact fictif",
            ],
            [
              "address",
              store.connected
                ? "Adresse professionnelle"
                : "Adresse professionnelle fictive",
            ],
          ] as const
        ).map(([key, label]) => (
          <Field
            key={key}
            label={label}
            value={cfg.business[key]}
            onChange={(v) =>
              setCfg({ ...cfg, business: { ...cfg.business, [key]: v } })
            }
          />
        ))}
        <Select
          label="Statut professionnel"
          value={cfg.business.status}
          items={[
            "Entreprise individuelle",
            "Microentreprise",
            "Société",
            "Association",
          ]}
          onChange={(status) =>
            setCfg({ ...cfg, business: { ...cfg.business, status } })
          }
        />
        <H2 style={{ marginTop: 24, marginBottom: 12 }}>Compte de versement</H2>
        <P muted style={{ marginBottom: 16 }}>
          Le rattachement de votre banque et de votre IBAN sera disponible à
          l’activation des paiements sécurisés.
        </P>
        <Note>
          {cfg.payoutReady
            ? "Versements activés · compte de test"
            : "Tests uniquement · aucun virement réel"}
        </Note>
        <Rule />
        <Row between>
          <P>Commission par réservation</P>
          <P bold>15 %</P>
        </Row>
        <Row between>
          <P>Abonnement</P>
          <P bold>0 €</P>
        </Row>
        <Row between>
          <P>Versement</P>
          <P bold>Après la séance</P>
        </Row>
        {!cfg.payoutReady && (
          <Button
            style={{ marginTop: 24 }}
            onPress={() => {
              const next = { ...cfg, payoutReady: true };
              setCfg(next);
              save(next);
            }}
          >
            Activer un compte de test
          </Button>
        )}
        <Button light style={{ marginTop: 12 }} onPress={() => save()}>
          Enregistrer
        </Button>
        <P small muted style={{ marginTop: 20 }}>
          Aucune donnée bancaire réelle. Les paiements réels restent reportés.
        </P>
      </>
    );
  if (section === "notifications")
    return store.account ? (
      <PushSettings
        owner={store.account.id}
        live={!!store.connected}
        store={store}
        setStore={setStore}
        onSaved={refresh}
      />
    ) : null;
  if (section === "calendars" || section === "blocks")
    return (
      <>
        {feedback}
        <H1>
          {section === "calendars"
            ? "Un planning.\nTous vos agendas."
            : "Bloquer un moment."}
        </H1>
        {section === "calendars" && (
          <>
            <CalendarConnections live={!!store.connected} />
          </>
        )}
        {section === "calendars" ? (
          <Setting
            title="Ajouter une indisponibilité"
            description="Un rendez-vous personnel ou une absence."
            onPress={() => go("config-native", "blocks")}
          />
        ) : (
          <>
            <Select
              label="Jour"
              value={blockDay}
              items={dates}
              onChange={setBlockDay}
            />
            <Field label="De" value={blockStart} onChange={setBlockStart} />
            <Field label="À" value={blockEnd} onChange={setBlockEnd} />
            <Field
              label="Libellé privé"
              value={blockTitle}
              onChange={setBlockTitle}
            />
            <Button
              onPress={() =>
                run(() => {
                  validateIntervals([[blockStart, blockEnd]]);
                  if (
                    store.bookings.some(
                      (b) =>
                        b.coach === actual &&
                        b.day === blockDay &&
                        b.status === "confirmed" &&
                        overlap(
                          b.time,
                          b.duration,
                          blockStart,
                          mins(blockEnd) - mins(blockStart),
                        ),
                    ) ||
                    (store.groups ?? []).some(
                      (g) =>
                        !g.cancelled &&
                        g.offer.coach === actual &&
                        g.day === blockDay &&
                        overlap(
                          g.time,
                          g.offer.duration,
                          blockStart,
                          mins(blockEnd) - mins(blockStart),
                        ),
                    )
                  )
                    throw Error(
                      "Une séance ou un cours occupe déjà ce moment.",
                    );
                  const next = {
                    ...cfg,
                    blocks: [
                      ...cfg.blocks,
                      {
                        id: uid(),
                        day: blockDay,
                        start: blockStart,
                        end: blockEnd,
                        title: blockTitle,
                      },
                    ],
                  };
                  setCfg(next);
                  save(next);
                })
              }
            >
              Bloquer ce créneau
            </Button>
            {cfg.blocks.map((b) => (
              <Setting
                key={b.id}
                title={b.title}
                description={`${b.day} · ${b.start}–${b.end} · Retirer`}
                onPress={() => {
                  const next = {
                    ...cfg,
                    blocks: cfg.blocks.filter((x) => x.id !== b.id),
                  };
                  setCfg(next);
                  save(next);
                }}
              />
            ))}
          </>
        )}
      </>
    );
  return <Note>Choisissez une rubrique de configuration.</Note>;
}
