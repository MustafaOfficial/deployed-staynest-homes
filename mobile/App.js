import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import { useFonts } from "expo-font";
import Feather from "@expo/vector-icons/Feather";
import { request } from "./api";
import { Button, Cover, Field, Icon, S, ink, muted, accent } from "./ui";
import { Auth, Editor, Reserve, Trip } from "./Forms";
import { examples, localSearch, today } from "./stays";

const initial = { q: "", max: "", page: 1 };
const emptyDemo = { saved: [], trips: [] };
const demoKey = "staynest-demo-v1";
function useApi(path, version, onExpired) {
  const [state, set] = useState({});
  useEffect(() => {
    if (!path) {
      set({});
      return;
    }
    const controller = new AbortController();
    set({ path, pending: true });
    request(path, "GET", undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) set({ path, data });
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e.status === 401) onExpired();
        set({ path, error: e.message });
      });
    return () => controller.abort();
  }, [path, version]);
  return state.path === path ? state : { pending: !!path };
}
function Notice({ children, action, label }) {
  return (
    <View style={S.box}>
      <Text style={S.p}>{children}</Text>
      {action && (
        <Button light onPress={action}>
          {label}
        </Button>
      )}
    </View>
  );
}
function Info({ home }) {
  return (
    <>
      <View style={S.bar}>
        <Icon name="map-pin" size={15} color={accent} />
        <Text style={[S.p, S.grow]}>{home.location}</Text>
        {home.rating > 0 && <Text style={S.p}>★ {home.rating}</Text>}
      </View>
      <Text style={S.h}>{home.name}</Text>
      <Text style={S.p}>
        <Text style={{ fontWeight: "bold", color: ink }}>${home.price}</Text> /
        night
      </Text>
    </>
  );
}
export default function App() {
  const [loaded, error] = useFonts(Feather.font);
  const [demo, changeMode] = useState(false);
  if (!loaded && !error)
    return (
      <View style={[S.root, { justifyContent: "center" }]}>
        <ActivityIndicator color={ink} />
      </View>
    );
  return (
    <StayNest
      key={String(demo)}
      demo={demo}
      switchMode={() => changeMode(!demo)}
    />
  );
}
function StayNest({ demo, switchMode }) {
  const [tab, setTab] = useState("Explore"),
    [detail, setDetail] = useState(null),
    [edit, setEdit] = useState(null);
  const [session, login] = useState(null),
    [version, bump] = useState(0);
  const [busy, setBusy] = useState(false),
    lock = useRef(false),
    scroll = useRef();
  const [filter, search] = useState(initial),
    [query, type] = useState(""),
    [limit, cap] = useState("");
  const [local, update] = useState(emptyDemo),
    [ready, markReady] = useState(!demo);
  const [sessionIssue, issue] = useState(false);
  const [checking, check] = useState(!demo);
  const user = demo ? { role: "guest", firstName: "Demo guest" } : session;
  const host = user?.role === "host";
  const refreshing = () => bump((v) => v + 1);
  function go(to) {
    Keyboard.dismiss();
    setTab(to);
    setEdit(null);
    setDetail(null);
  }
  function back() {
    if (detail || edit) {
      setEdit(null);
      setDetail(null);
    } else if (tab !== "Explore") go("Explore");
    else return false;
    return true;
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener(
      "hardwareBackPress",
      () => busy || back(),
    );
    return () => listener.remove();
  });
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [tab, edit, detail, filter]);
  useEffect(() => {
    if (demo) {
      Storage.getItem(demoKey)
        .then((raw) => {
          if (raw) update(JSON.parse(raw));
        })
        .catch(() => Alert.alert("Demo data could not be read"))
        .finally(() => markReady(true));
      return;
    }
    const controller = new AbortController();
    request("/auth/me", "GET", undefined, controller.signal)
      .then((r) => login(r.user))
      .catch(() => issue(true))
      .finally(() => check(false));
    return () => controller.abort();
  }, [demo]);
  async function store(next) {
    await Storage.setItem(demoKey, JSON.stringify(next));
    update(next);
  }
  function expired() {
    login(null);
    go("Account");
  }
  async function run(work) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await work();
    } catch (e) {
      if (e.status === 401 && user) expired();
      Alert.alert("StayNest", e.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const path =
    "/homes?q=" +
    encodeURIComponent(filter.q) +
    "&max=" +
    encodeURIComponent(filter.max) +
    "&page=" +
    filter.page;
  const catalogue = useApi(demo ? null : path, version, expired);
  const favourites = useApi(
    !demo && user ? "/favourites" : null,
    version,
    expired,
  );
  const listing = useApi(
    !demo && detail ? "/homes/" + detail._id : null,
    version,
    expired,
  );
  const modern = !!catalogue.data?.pages;
  const management = useApi(
    !demo && host && tab === "Hosting" && modern ? "/host/homes" : null,
    version,
    expired,
  );
  const bookings = useApi(
    !demo && user && !host && modern && tab === "Trips" ? "/bookings" : null,
    version,
    expired,
  );
  const saved = demo
    ? examples.filter((h) => local.saved.includes(h._id))
    : favourites.data?.homes || [];
  const results = modern
    ? catalogue.data.homes
    : localSearch(
        demo ? examples : catalogue.data?.homes || [],
        filter.q,
        filter.max,
      );
  const day = bookings.data?.today || today();
  const trips = demo ? local.trips : bookings.data?.bookings || [];
  const home =
    demo && detail
      ? { ...detail, unavailable: trips.filter((t) => t.homeId === detail._id) }
      : listing.data?.home;
  const isSaved = (h) => saved.some((s) => s._id === h._id);
  function toggle(h) {
    if (!user) {
      go("Account");
      return;
    }
    run(async () => {
      const remove = isSaved(h);
      if (demo)
        await store({
          ...local,
          saved: remove
            ? local.saved.filter((id) => id !== h._id)
            : [...local.saved, h._id],
        });
      else {
        if (remove) await request("/favourites/" + h._id, "DELETE");
        else await request("/favourites", "POST", { homeId: h._id });
        refreshing();
      }
    });
  }
  function reserve(body, total) {
    run(async () => {
      if (demo)
        await store({
          ...local,
          trips: [
            { ...body, _id: String(Date.now()), name: home.name, total },
            ...trips,
          ],
        });
      else await request("/bookings", "POST", body);
      go("Trips");
      refreshing();
    });
  }
  function changeTrip(id, data) {
    run(async () => {
      if (demo)
        await store({
          ...local,
          trips: data
            ? trips.map((t) => (t._id === id ? { ...t, ...data } : t))
            : trips.filter((t) => t._id !== id),
        });
      else
        await request(
          "/bookings/" + id + (data ? "/review" : ""),
          data ? "POST" : "DELETE",
          data,
        );
      refreshing();
    });
  }
  function wait(r) {
    if (r.pending)
      return (
        <View style={[S.bar, { padding: 12 }]}>
          <ActivityIndicator color={ink} />
          <Text style={[S.p, S.grow]}>Connecting to StayNest…</Text>
        </View>
      );
    if (r.error)
      return (
        <Notice label="Retry" action={refreshing}>
          {r.error}
        </Notice>
      );
    return null;
  }
  function heart(h) {
    const selected = isSaved(h);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected ? "Remove from saved" : "Save home"}
        disabled={busy || checking || !!favourites.pending}
        onPress={() => toggle(h)}
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          width: 44,
          height: 44,
          backgroundColor: selected ? ink : "white",
          borderRadius: 23,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="heart" color={selected ? "white" : ink} />
      </Pressable>
    );
  }
  function card(h) {
    return (
      <View
        key={h._id}
        style={[S.box, { overflow: "hidden", padding: 0, gap: 0 }]}
      >
        <Pressable accessibilityRole="button" onPress={() => setDetail(h)}>
          <Cover home={h} />
          <View style={{ padding: 16, gap: 5 }}>
            <Info home={h} />
          </View>
        </Pressable>
        {heart(h)}
        {tab === "Hosting" && Array.isArray(h.upcoming) && (
          <View style={{ padding: 14, gap: 10 }}>
            {h.upcoming.map((b) => (
              <Text key={b.arrival} style={S.p}>
                {b.arrival} → {b.departure}
              </Text>
            ))}
            <View style={S.bar}>
              <Button light icon="edit" onPress={() => setEdit(h)}>
                Edit
              </Button>
              {!h.hasBookings && (
                <Button
                  danger
                  onPress={() =>
                    Alert.alert("Delete listing?", h.name, [
                      { text: "Cancel" },
                      {
                        text: "Delete",
                        onPress: () =>
                          run(async () => {
                            await request("/host/homes/" + h._id, "DELETE");
                            refreshing();
                          }),
                      },
                    ])
                  }
                >
                  Delete
                </Button>
              )}
            </View>
          </View>
        )}
      </View>
    );
  }
  const offline = (
    <Notice action={switchMode} label="Try booking in demo">
      The current live server doesn’t support reservations yet. Demo stays are
      stored only on this phone.
    </Notice>
  );
  const nothing = (
    <Notice label="Explore homes" action={() => go("Explore")}>
      Nothing here yet. Open a home to get started.
    </Notice>
  );
  const title = edit
    ? edit._id
      ? "Edit listing"
      : "List a home"
    : detail
      ? "Home details"
      : {
          Explore: "Find your stay",
          Saved: "Saved homes",
          Account: "Your account",
          Hosting: "Your listings",
          Trips: "Your trips",
        }[tab];
  const pages = catalogue.data?.pages || 1,
    page = catalogue.data?.page || 1;
  function content() {
    if (!ready) return <ActivityIndicator />;
    if (edit)
      return (
        <Editor
          home={edit._id ? edit : null}
          run={run}
          busy={busy}
          done={() => {
            go("Hosting");
            refreshing();
          }}
        />
      );
    if (detail)
      return (
        wait(listing) ||
        (home ? (
          <View style={[S.box, { padding: 0, overflow: "hidden", gap: 0 }]}>
            <Cover home={home} large />
            {heart(home)}
            <View style={{ padding: 16, gap: 12 }}>
              <Info home={home} />
              <Text style={S.p}>
                {home.description || "No description provided."}
              </Text>
              {host ? null : home.bookable === undefined ? (
                offline
              ) : !home.bookable ? (
                <Text style={S.p}>Currently unavailable</Text>
              ) : !user ? (
                <Button onPress={() => go("Account")}>
                  Sign in to reserve
                </Button>
              ) : (
                <Reserve {...{ home, busy, reserve, demo }} />
              )}
              {home.reviews?.map((r, i) => (
                <Text key={i} style={S.p}>
                  {r.stars} ★ · {r.review}
                </Text>
              ))}
            </View>
          </View>
        ) : null)
      );
    if (tab === "Explore")
      return (
        <>
          <View style={[S.bar, { alignItems: "stretch" }]}>
            <Field
              style={{ flex: 2 }}
              value={query}
              placeholder="City or home"
              returnKeyType="search"
              onSubmitEditing={() => search({ q: query, max: limit, page: 1 })}
              onChangeText={type}
            />
            <Field
              style={S.grow}
              placeholder="Max $"
              keyboardType="numeric"
              value={limit}
              onChangeText={(v) => cap(v.replace(/[^0-9.]/g, ""))}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search"
              onPress={() => {
                Keyboard.dismiss();
                search({ q: query.trim(), max: limit, page: 1 });
              }}
              style={{
                width: 49,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: ink,
                borderRadius: 14,
              }}
            >
              <Icon name="search" color="white" />
            </Pressable>
          </View>
          <View style={S.bar}>
            <Text style={[S.p, S.grow]}>
              {catalogue.pending
                ? "Loading homes…"
                : catalogue.error
                  ? "Listings unavailable"
                  : (catalogue.data?.total ?? results.length) + " stays"}
            </Text>
            {!!(filter.q || filter.max) && (
              <Button
                light
                onPress={() => {
                  type("");
                  cap("");
                  search(initial);
                }}
              >
                Clear
              </Button>
            )}
          </View>
          {wait(catalogue) ||
            (results.length ? (
              results.map(card)
            ) : (
              <Notice>Try a different location or a higher price.</Notice>
            ))}
          {pages > 1 && (
            <View style={[S.bar, { justifyContent: "space-between" }]}>
              <Button
                light
                disabled={page <= 1}
                onPress={() => search({ ...filter, page: page - 1 })}
              >
                Previous
              </Button>
              <Text style={S.p}>
                {page} / {pages}
              </Text>
              <Button
                light
                disabled={page >= pages}
                onPress={() => search({ ...filter, page: page + 1 })}
              >
                Next
              </Button>
            </View>
          )}
        </>
      );
    if (checking) return <ActivityIndicator />;
    if (tab === "Account")
      return (
        <>
          {sessionIssue && (
            <Text style={S.p}>The previous session could not be checked.</Text>
          )}
          {user ? (
            <View style={S.box}>
              <Text style={S.h}>
                {user.firstName} {user.lastName}
              </Text>
              <Text style={S.p}>
                {user.email
                  ? user.email + " · " + user.role
                  : "Local test account"}
              </Text>
              {demo ? (
                <Button light onPress={() => run(() => store(emptyDemo))}>
                  Clear demo stays and favourites
                </Button>
              ) : (
                <Button
                  light
                  onPress={() =>
                    run(async () => {
                      await request("/auth/logout", "POST");
                      login(null);
                      go("Explore");
                    })
                  }
                >
                  Sign out
                </Button>
              )}
            </View>
          ) : (
            <Auth
              {...{ busy, run }}
              signIn={(u) => {
                login(u);
                issue(false);
                go(u.role === "host" ? "Hosting" : "Explore");
              }}
            />
          )}
          <Notice
            action={switchMode}
            label={demo ? "Return to live" : "Try demo"}
          >
            {demo
              ? "Demo reservations stay on this device."
              : "You are connected to the live StayNest website. Account and listing changes are real."}
          </Notice>
        </>
      );
    if (tab === "Trips" && !demo && !modern) return wait(catalogue) || offline;
    if (!user)
      return (
        <Notice action={() => go("Account")} label="Sign in">
          Sign in to see your {tab.toLowerCase()}.
        </Notice>
      );
    if (tab === "Saved")
      return wait(favourites) || (saved.length ? saved.map(card) : nothing);
    if (tab === "Hosting")
      return (
        <>
          <Button icon="plus" onPress={() => setEdit({})}>
            List a home
          </Button>
          {wait(catalogue) ||
            (!modern ? (
              <Notice>
                Editing is unavailable until the server can verify which homes
                you own.
              </Notice>
            ) : (
              wait(management) || management.data?.homes?.map(card)
            ))}
        </>
      );
    return (
      wait(bookings) ||
      (trips.length
        ? trips.map((item) => (
            <Trip
              key={item._id}
              {...{ item, day, busy }}
              cancel={() => changeTrip(item._id)}
              review={(data) => changeTrip(item._id, data)}
            />
          ))
        : nothing)
    );
  }
  const tabs = {
    Explore: "compass",
    Saved: "heart",
    ...(host ? { Hosting: "home" } : { Trips: "briefcase" }),
    Account: "user",
  };
  return (
    <View style={S.root}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#faf9f5"
        translucent={false}
      />
      <View style={[S.bar, { paddingHorizontal: 18, paddingVertical: 12 }]}>
        {detail || edit ? (
          <Pressable
            disabled={busy}
            accessibilityLabel="Back"
            onPress={back}
            hitSlop={12}
          >
            <Icon name="arrow-left" />
          </Pressable>
        ) : (
          <Icon name="home" size={25} />
        )}
        <Text style={[S.h, S.grow]}>StayNest</Text>
        {busy && <ActivityIndicator color={ink} />}
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={switchMode}
          style={{
            padding: 12,
            backgroundColor: demo ? "#ffebce" : "#e1efe8",
            borderRadius: 22,
          }}
        >
          <Text style={{ color: ink, fontWeight: "700" }}>
            {demo ? "Exit demo" : "Try demo"}
          </Text>
        </Pressable>
      </View>
      {demo && (
        <Text
          style={{
            textAlign: "center",
            backgroundColor: "#ffe9ca",
            color: "#764021",
            padding: 7,
          }}
        >
          Demo · Sample homes, no real reservations
        </Text>
      )}
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 18, gap: 15, paddingBottom: 36 }}
        refreshControl={
          !demo && !edit ? (
            <RefreshControl refreshing={false} onRefresh={refreshing} />
          ) : undefined
        }
      >
        <Text style={S.title}>{title}</Text>
        {content()}
      </ScrollView>
      <View style={S.nav}>
        {Object.entries(tabs).map(([name, icon]) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: name === tab }}
            disabled={busy}
            onPress={() => go(name)}
            style={{
              flex: 1,
              alignItems: "center",
              paddingVertical: 7,
              gap: 4,
            }}
          >
            <Icon name={icon} color={name === tab ? ink : muted} />
            <Text
              style={{
                color: name === tab ? ink : muted,
                fontWeight: name === tab ? "800" : "400",
                fontSize: 12,
              }}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
