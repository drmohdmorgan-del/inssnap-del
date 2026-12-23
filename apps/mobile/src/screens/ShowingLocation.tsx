/**
 * Live location card for a confirmed showing (2026-12-23).
 *
 * Foreground only, consent first: nothing is sent until the broker or
 * the prospect taps the consent button and grants the system location
 * permission. Positions go out at most every five seconds while this
 * card is mounted. The map shows moving broker and prospect markers,
 * the route to the property, and a labeled ETA, but only when both
 * sides consented. A position older than 120 seconds is shown stale,
 * with its age and no ETA. Stopping deletes the stored position on the
 * server at once. The resident never sees this card and is never
 * tracked.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import * as Location from "expo-location";
import MapView, { Marker, Polyline } from "react-native-maps";
import type { InssnappClient } from "../api/client";
import type { LocationParticipant, ShowingLocationView } from "../api/types";
import { Body, Button, Card, Muted, Subtitle, theme } from "../ui/components";

type Locale = "en" | "es";

const STRINGS: Record<Locale, Record<string, string>> = {
  en: {
    title: "Live location for this showing",
    body: "Share your location only for this showing, only while it is confirmed or in progress. The other party sees you only if they also consented. Stopping deletes your stored position right away. The resident is never tracked.",
    share: "I consent — share my location",
    sharing: "Sharing your location for this showing.",
    stop: "Stop sharing",
    denied: "Location permission was denied, so nothing is being shared.",
    failed: "Sharing could not start. Check your connection and try again.",
    broker: "Broker",
    prospect: "Prospect",
    property: "Property",
    stale: "Stale",
    eta: "ETA",
    min: "min",
    km: "km",
    routed: "routed by OSRM",
    estimate: "estimate",
    noPosition: "Consented. Waiting for the first position.",
  },
  es: {
    title: "Ubicación en vivo para esta visita",
    body: "Comparta su ubicación solo para esta visita, solo mientras esté confirmada o en curso. La otra parte lo verá solo si también dio su consentimiento. Al detener, su ubicación guardada se elimina de inmediato. El residente nunca es rastreado.",
    share: "Doy mi consentimiento — compartir mi ubicación",
    sharing: "Compartiendo su ubicación para esta visita.",
    stop: "Dejar de compartir",
    denied: "El permiso de ubicación fue denegado, así que no se comparte nada.",
    failed: "No se pudo iniciar. Revise su conexión e inténtelo de nuevo.",
    broker: "Agente",
    prospect: "Interesado",
    property: "Propiedad",
    stale: "Sin actualizar",
    eta: "Llegada estimada",
    min: "min",
    km: "km",
    routed: "ruta de OSRM",
    estimate: "estimación",
    noPosition: "Consentimiento dado. Esperando la primera ubicación.",
  },
};

const SEND_EVERY_MS = 5000;
const POLL_MS = 5000;

export function ShowingLocationCard({
  client,
  showingId,
}: {
  client: InssnappClient;
  showingId: string;
}) {
  const [locale, setLocale] = useState<Locale>("en");
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ShowingLocationView | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const lastSentRef = useRef(0);
  const t = STRINGS[locale];

  const refresh = useCallback(async () => {
    try {
      setView(await client.showingLocation(showingId));
    } catch {
      // The next poll retries; the card keeps its last state.
    }
  }, [client, showingId]);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  // Leaving the card stops the foreground watch. The stored position
  // then goes stale on its own within 120 seconds.
  useEffect(
    () => () => {
      watchRef.current?.remove();
      watchRef.current = null;
    },
    [],
  );

  async function startSharing() {
    setError(null);
    setBusy(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setError(t.denied);
        return;
      }
      await client.consentLocation(showingId);
      setSharing(true);
      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: SEND_EVERY_MS,
          distanceInterval: 10,
        },
        (position) => {
          const now = Date.now();
          if (now - lastSentRef.current < SEND_EVERY_MS) return;
          lastSentRef.current = now;
          void client
            .sendLocation(
              showingId,
              position.coords.latitude,
              position.coords.longitude,
              position.coords.accuracy,
            )
            .then(() => refresh())
            .catch(() => undefined);
        },
      );
      await refresh();
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  async function stopSharing() {
    watchRef.current?.remove();
    watchRef.current = null;
    setSharing(false);
    await client.stopLocation(showingId).catch(() => undefined);
    await refresh();
  }

  const property = view?.property ?? null;
  const participants = view?.participants ?? [];
  const located = participants.filter(
    (p): p is LocationParticipant & { latitude: number; longitude: number } =>
      p.latitude !== null && p.longitude !== null,
  );
  const center =
    located[0] ??
    (property && property.latitude !== null && property.longitude !== null
      ? { latitude: property.latitude, longitude: property.longitude }
      : null);

  return (
    <Card>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Subtitle>{t.title}</Subtitle>
        <Button
          label={locale === "en" ? "ES" : "EN"}
          kind="ghost"
          onPress={() => setLocale(locale === "en" ? "es" : "en")}
        />
      </View>
      <Muted>{t.body}</Muted>
      {error ? (
        <Text style={{ color: "#b91c1c", fontSize: 13, fontWeight: "600" }}>{error}</Text>
      ) : null}
      {sharing ? (
        <View>
          <Body>{t.sharing}</Body>
          <Button label={t.stop} kind="danger" onPress={() => void stopSharing()} />
        </View>
      ) : (
        <Button
          label={t.share}
          disabled={busy}
          onPress={() => void startSharing()}
        />
      )}

      {center ? (
        <MapView
          style={{ height: 280, borderRadius: 12, marginTop: 12 }}
          initialRegion={{
            latitude: center.latitude,
            longitude: center.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          showsUserLocation={false}
          showsMyLocationButton={false}
        >
          {property && property.latitude !== null && property.longitude !== null ? (
            <Marker
              coordinate={{
                latitude: property.latitude,
                longitude: property.longitude,
              }}
              title={property.name}
              description={t.property}
              pinColor="#10b981"
            />
          ) : null}
          {located.map((participant) => (
            <React.Fragment key={`${participant.showingId}:${participant.userId}`}>
              <Marker
                coordinate={{
                  latitude: participant.latitude,
                  longitude: participant.longitude,
                }}
                title={`${participant.role === "broker" ? t.broker : t.prospect}${
                  participant.name ? ` · ${participant.name}` : ""
                }`}
                description={
                  participant.stale
                    ? `${t.stale} · ${participant.ageSeconds}s`
                    : participant.eta
                      ? `${t.eta} ${participant.eta.minutes} ${t.min} · ${
                          participant.eta.source === "osrm" ? t.routed : t.estimate
                        }`
                      : undefined
                }
                pinColor={
                  participant.stale
                    ? "#94a3b8"
                    : participant.role === "broker"
                      ? "#7c3aed"
                      : "#0284c7"
                }
              />
              {participant.eta?.route && participant.eta.route.length > 1 && !participant.stale ? (
                <Polyline
                  coordinates={participant.eta.route.map(([latitude, longitude]) => ({
                    latitude,
                    longitude,
                  }))}
                  strokeColor={participant.role === "broker" ? "#7c3aed" : "#0284c7"}
                  strokeWidth={4}
                  lineDashPattern={
                    participant.eta.source === "estimate" ? [6, 8] : undefined
                  }
                />
              ) : null}
            </React.Fragment>
          ))}
        </MapView>
      ) : null}

      {participants.map((participant) => (
        <Text
          key={`row-${participant.showingId}:${participant.userId}`}
          style={{ color: theme.ink, fontSize: 13, marginTop: 6 }}
        >
          {participant.role === "broker" ? t.broker : t.prospect}
          {participant.name ? ` · ${participant.name}` : ""}
          {participant.latitude === null
            ? ` — ${t.noPosition}`
            : participant.stale
              ? ` — ${t.stale} · ${participant.ageSeconds}s`
              : participant.eta
                ? ` — ${t.eta} ${participant.eta.minutes} ${t.min} · ${participant.eta.distanceKm} ${t.km} · ${
                    participant.eta.source === "osrm" ? t.routed : t.estimate
                  }`
                : ""}
        </Text>
      ))}
    </Card>
  );
}
