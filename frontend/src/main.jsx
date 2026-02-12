import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { DappProvider } from "./context/DappContext";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <DappProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DappProvider>
  </React.StrictMode>
);
