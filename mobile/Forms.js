import React, { useState } from "react";
import { View, Text, Pressable, Image, Alert } from "react-native";
import * as Picker from "expo-image-picker";
import { Button, Field, Icon, S, ink } from "./ui";
import { request } from "./api";
import { today, dayAfter, estimate } from "./stays";

export function Auth({ run, busy, signIn }) {
  const [signup, toggle] = useState(false);
  const [values, set] = useState({ role: "guest", terms: "no" });
  const change = (k, v) => set((old) => ({ ...old, [k]: v }));
  const field = (k, label, props = {}) => (
    <Field
      label={label}
      value={values[k] || ""}
      onChangeText={(v) => change(k, v)}
      {...props}
    />
  );
  function submit() {
    run(async () => {
      const email = values.email?.trim(),
        password = values.password;
      if (!email || !password) throw Error("Enter your email and password.");
      if (signup) {
        await request("/auth/signup", "POST", { ...values, email });
        toggle(false);
        set({ email, role: "guest", terms: "no" });
        Alert.alert("Account created", "Sign in to continue.");
      } else {
        const { user } = await request("/auth/login", "POST", {
          email,
          password,
        });
        signIn(user);
      }
    });
  }
  return (
    <View style={S.box}>
      <Text style={S.h}>
        {signup ? "Create an account" : "Sign in to StayNest"}
      </Text>
      {signup && (
        <>
          <View style={S.bar}>
            {["guest", "host"].map((r) => (
              <Button
                key={r}
                style={S.grow}
                light={values.role !== r}
                onPress={() => change("role", r)}
              >
                {r === "guest" ? "Guest" : "Host"}
              </Button>
            ))}
          </View>
          {field("firstName", "First name")}
          {field("lastName", "Last name")}
        </>
      )}
      {field("email", "Email", {
        autoCapitalize: "none",
        autoCorrect: false,
        keyboardType: "email-address",
      })}
      {field("password", "Password", {
        autoCapitalize: "none",
        secureTextEntry: true,
      })}
      {signup && (
        <>
          <Text style={S.p}>
            Use 8 or more characters with an uppercase letter, number and
            special character. No spaces.
          </Text>
          {field("confirmPassword", "Confirm password", {
            secureTextEntry: true,
            autoCapitalize: "none",
          })}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: values.terms === "yes" }}
            onPress={() =>
              change("terms", values.terms === "yes" ? "no" : "yes")
            }
            style={S.bar}
          >
            <Icon name={values.terms === "yes" ? "check-square" : "square"} />
            <Text style={[S.p, S.grow]}>
              I agree to the StayNest terms and conditions
            </Text>
          </Pressable>
        </>
      )}
      <Button disabled={busy} onPress={submit}>
        {signup ? "Create account" : "Sign in"}
      </Button>
      <Button light disabled={busy} onPress={() => toggle(!signup)}>
        {signup ? "Back to sign in" : "Create account"}
      </Button>
    </View>
  );
}

export function Editor({ home, run, busy, done }) {
  const [values, set] = useState(home || {});
  const [photo, choose] = useState(null);
  const field = (key, label, opts = {}) => (
    <Field
      label={label}
      value={values[key] || ""}
      onChangeText={(v) => set({ ...values, [key]: v })}
      {...opts}
    />
  );
  function pick() {
    run(async () => {
      const result = await Picker.launchImageLibraryAsync({
        quality: 0.8,
        mediaTypes: ["images"],
      });
      if (result.canceled) return;
      const image = result.assets[0];
      if (image.fileSize > 5 * 1024 * 1024)
        throw Error("Choose a photo smaller than 5 MB.");
      choose(image);
    });
  }
  function save() {
    run(async () => {
      if (
        !values.name?.trim() ||
        !values.location?.trim() ||
        !/^\d{1,7}(\.\d{1,2})?$/.test(values.price) ||
        !(Number(values.price) > 0)
      )
        throw Error("Enter a name, location and positive nightly rate.");
      if (!home && !photo) throw Error("Choose a photo.");
      const data = new FormData();
      for (const key of ["name", "location", "price", "description"])
        data.append(key, (values[key] || "").trim());
      if (photo) {
        const png = photo.uri.toLowerCase().endsWith(".png");
        data.append("photoUrl", {
          uri: photo.uri,
          type: png ? "image/png" : "image/jpeg",
          name: png ? "home.png" : "home.jpg",
        });
      }
      await request(
        "/host/homes" + (home ? "/" + home._id : ""),
        home ? "PUT" : "POST",
        data,
      );
      done();
    });
  }
  return (
    <View style={S.box}>
      {field("name", "Property name")}
      {field("location", "Location")}
      {field("price", "Nightly price ($)", { keyboardType: "decimal-pad" })}
      {field("description", "About the home", { multiline: true })}
      {photo && (
        <Image
          source={{ uri: photo.uri }}
          style={{ height: 165, borderRadius: 15 }}
        />
      )}
      <Button light disabled={busy} icon="image" onPress={pick}>
        {home ? "Replace photo" : "Choose photo"}
      </Button>
      <Text style={S.p}>
        PNG or JPEG up to 5 MB.{" "}
        {home ? "Leave unchanged to keep the current photo." : ""}
      </Text>
      <Button
        disabled={busy}
        onPress={() =>
          Alert.alert(
            "Publish to StayNest?",
            "This listing will be visible on the live website.",
            [{ text: "Cancel" }, { text: "Publish", onPress: save }],
          )
        }
      >
        {home ? "Save changes" : "Publish home"}
      </Button>
    </View>
  );
}

export function Reserve({ home, busy, reserve, demo }) {
  const day = home.today || today();
  const [arrival, start] = useState(""),
    [departure, end] = useState("");
  const [month, setMonth] = useState(day.slice(0, 7) + "-01");
  const quote = estimate(home, arrival, departure);
  const first = new Date(month);
  function move(n) {
    const d = new Date(month);
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 10));
  }
  const pickingEnd = arrival && !departure;
  return (
    <View style={S.box}>
      <Text style={S.h}>
        {pickingEnd
          ? "Choose check-out"
          : departure
            ? "Your dates"
            : "Choose check-in"}
      </Text>
      <View style={S.bar}>
        <Button
          light
          disabled={month.slice(0, 7) <= day.slice(0, 7)}
          onPress={() => move(-1)}
        >
          ‹
        </Button>
        <Text style={[S.h, S.grow, { fontSize: 16, textAlign: "center" }]}>
          {first.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </Text>
        <Button light onPress={() => move(1)}>
          ›
        </Button>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {"SMTWTFS".split("").map((l, i) => (
          <Text
            key={i}
            style={[S.tag, { width: "14.28%", textAlign: "center" }]}
          >
            {l}
          </Text>
        ))}
        {Array.from({ length: first.getUTCDay() }, (_, i) => (
          <View key={"b" + i} style={{ width: "14.28%" }} />
        ))}
        {Array.from({ length: 31 }, (_, i) => {
          const date = dayAfter(month, i);
          if (date.slice(0, 7) !== month.slice(0, 7)) return null;
          const selected = date === arrival || date === departure;
          const disabled =
            date < day ||
            (pickingEnd && date > arrival
              ? !estimate(home, arrival, date)
              : !estimate(home, date, dayAfter(date)));
          return (
            <Pressable
              key={date}
              accessibilityLabel={date}
              accessibilityRole="button"
              disabled={disabled}
              onPress={() => {
                if (pickingEnd && date > arrival) end(date);
                else {
                  start(date);
                  end("");
                }
              }}
              style={{
                width: "14.28%",
                height: 40,
                justifyContent: "center",
                borderRadius: 10,
                backgroundColor: selected
                  ? ink
                  : date > arrival && date < departure
                    ? "#e5efe9"
                    : "white",
              }}
            >
              <Text
                style={{
                  textAlign: "center",
                  color: selected ? "white" : disabled ? "#acb7b4" : ink,
                  fontWeight: "600",
                }}
              >
                {i + 1}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={S.p}>
        {arrival || "Check-in"} → {departure || "Check-out"}
      </Text>
      {quote && (
        <Text style={S.h}>
          {quote.nights} {quote.nights === 1 ? "night" : "nights"} · $
          {quote.total.toFixed(2)} total
        </Text>
      )}
      <Button
        disabled={busy || !quote}
        onPress={() =>
          Alert.alert(
            demo ? "Reserve in demo?" : "Confirm your stay?",
            arrival + " → " + departure + " · $" + quote.total.toFixed(2),
            [
              { text: "Cancel" },
              {
                text: "Confirm",
                onPress: () =>
                  reserve(
                    { homeId: home._id, arrival, departure, price: home.price },
                    quote.total,
                  ),
              },
            ],
          )
        }
      >
        {demo ? "Try reservation" : "Reserve stay"}
      </Button>
    </View>
  );
}

export function Trip({ item, day, busy, cancel, review }) {
  const [stars, rate] = useState(5),
    [message, write] = useState("");
  const completed = item.departure <= day;
  return (
    <View style={S.box}>
      <Text style={S.tag}>
        {completed
          ? "COMPLETED"
          : item.arrival > day
            ? "UPCOMING"
            : "IN PROGRESS"}
      </Text>
      <Text style={S.h}>{item.name}</Text>
      <Text style={S.p}>
        {item.arrival} → {item.departure} · ${Number(item.total).toFixed(2)}
      </Text>
      {item.arrival > day && (
        <Button
          danger
          disabled={busy}
          onPress={() =>
            Alert.alert("Cancel this stay?", item.name, [
              { text: "Keep stay" },
              { text: "Cancel stay", onPress: cancel },
            ])
          }
        >
          Cancel stay
        </Button>
      )}
      {completed &&
        (item.stars ? (
          <Text style={S.p}>
            {item.stars} ★ · {item.review}
          </Text>
        ) : (
          <>
            <View style={S.bar}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Pressable
                  key={i}
                  accessibilityLabel={i + " stars"}
                  onPress={() => rate(i)}
                >
                  <Text
                    style={{
                      fontSize: 28,
                      color: i <= stars ? "#c07618" : "#a8b4ae",
                    }}
                  >
                    ★
                  </Text>
                </Pressable>
              ))}
            </View>
            <Field
              label="Review"
              maxLength={800}
              multiline
              value={message}
              onChangeText={write}
            />
            <Button
              disabled={busy || !message.trim()}
              onPress={() => review({ stars, review: message })}
            >
              Publish review
            </Button>
          </>
        ))}
    </View>
  );
}
