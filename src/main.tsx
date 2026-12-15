import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./app/App";
import "./styles/global.css";
const offline=Boolean(document.documentElement.dataset.previewBase);
const Router=offline?HashRouter:BrowserRouter;
if(offline) document.addEventListener("click",event=>{
 if(event.defaultPrevented)return;
 const anchor=(event.target as Element | null)?.closest?.('a[href^="#"]');
 const href=anchor?.getAttribute("href");
 if(href&&!href.startsWith("#/")){const target=document.getElementById(href.slice(1));if(target){event.preventDefault();target.scrollIntoView();if(href==="#main"){target.tabIndex=-1;target.focus();}}}
});
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>,
);
