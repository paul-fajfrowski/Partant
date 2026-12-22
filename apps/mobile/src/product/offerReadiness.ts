import { type Store, type Coach, type Offer, configFor, offerFormats, slotsFor, addDays, today, now, locationsReady } from "./model";
import { canOffer } from "./verification";

/** Presentation only. Booking eligibility stays in the shared slotsFor engine. */
export function offerReadiness(store: Store, coach: Coach, offer: Offer) {
  const cfg = configFor(store, coach.id);
  if (!offer.active) return { label: "En pause", section: "offers", action: "Modifier l’offre" };
  if (cfg.suspension?.active) return { label: "Profil suspendu", section: "documents", action: "Voir mon dossier" };
  if (!canOffer(cfg.dossier, coach, offer, today()))
    return { label: "Validation de la pratique attendue", section: "documents", action: "Voir mon dossier" };
  if (!offerFormats(coach, offer).length || !locationsReady(store, { ...coach, formats: offerFormats(coach, offer) }))
    return { label: "Lieux à compléter", section: "places", action: "Configurer mes lieux" };
  const calendar = store.calendarStatus?.[coach.id];
  if (calendar?.connected && (calendar.error || now() - calendar.updatedAt > 15 * 60000))
    return { label: "Agenda connecté à vérifier", section: "calendars", action: "Vérifier mon agenda" };
  // Like publication, preview only lifts the publication flag, never dossier or conflicts.
  const preview = { ...store, settings: { ...store.settings, [coach.id]: { ...cfg, published: true } } };
  for (let i = 0; i < cfg.horizon; i++) {
    if (slotsFor(coach, addDays(today(), i), preview, offer).length)
      return cfg.published
        ? { label: "Réservable", section: "schedule", action: "Voir mes disponibilités" }
        : { label: "Prête · profil non publié", section: "publish", action: "Préparer ma mise en ligne" };
  }
  return offer.kind === "Groupe"
    ? { label: "Aucun cours avec une place disponible", section: "groups", action: "Voir mes cours en groupe" }
    : { label: "Active · aucun départ réservable", section: "schedule", action: "Ajuster mes disponibilités" };
}
