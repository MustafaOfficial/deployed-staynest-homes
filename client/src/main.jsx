import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
// Import global reset, font stack, and CSS colour variables once for the whole app
import "./styles/global.css";
import App from "./App.jsx";
import store from "./store/store.js";

// Mount the root React component (<App />) inside the #root div in index.html.
// Provider makes the shared Redux store available to App and all routed descendants.
// StrictMode helps catch common React bugs and deprecated patterns during development.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
